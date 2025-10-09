import {
  create,
  insert,
  search,
  save,
  load,
  count,
  type AnyOrama,
} from "@orama/orama";
import { persist, restore } from "@orama/plugin-data-persistence";
import { db } from "@/server/db";
import { getEmbeddings } from "@/lib/embedding";

export class OramaClient {
  //@ts-ignore
  private orama: AnyOrama;
  private accountId: string;

  constructor(accountId: string) {
    this.accountId = accountId;
  }

  async saveIndex() {
    const index = await persist(this.orama, "json");
    await db.account.update({
      where: {
        id: this.accountId,
      },
      data: {
        binaryIndex: index,
      },
    });
    console.log('Saved Orama index for account:', this.accountId);
  }

  async init() {
    const account = await db.account.findUnique({
      where: {
        id: this.accountId,
      },
    });
    if (!account) {
      throw new Error(`Account not found: ${this.accountId}`);
    }

    try {
      if (account.binaryIndex) {
        console.log('📚 Loading existing Orama index for account:', this.accountId);
        this.orama = await restore("json", account.binaryIndex as any);
        const docCount = await count(this.orama);
        console.log(`✅ Loaded existing index with ${docCount} documents`);
      } else {
        console.log('🆕 Creating new Orama index for account:', this.accountId);
        this.orama = await create({
          schema: {
            subject: "string",
            body: "string",
            rawBody: "string",
            from: "string",
            to: "string[]",
            sentAt: "string",
            threadId: "string",
          },
        });
        await this.saveIndex();
        console.log('✅ Created and saved new Orama index');
      }
    } catch (error) {
      console.error('❌ Error initializing Orama index:', error);
      // If loading fails, create a new index
      console.log('🔄 Creating fresh index due to initialization error');
      this.orama = await create({
        schema: {
          subject: "string",
          body: "string",
          rawBody: "string",
          from: "string",
          to: "string[]",
          sentAt: "string",
          threadId: "string",
        },
      });
      await this.saveIndex();
    }
  }
  async vectorSearch({term} : {term: string}){
    const embedding = await getEmbeddings(term);
    const results = await search(this.orama, {
      mode:'hybrid',
      term,
      vector: {
        value: embedding,
        property: 'embedding',
      },
      similarity : 0.8,
      limit: 10,
    });
    
    
    return results;
  }

  async search({ term }: { term: string }) {
    const docCount = await count(this.orama);
    console.log('Total documents in index:', docCount);
    
    const results = await search(this.orama, {
      term,
    });
    
    console.log('Search term:', term);
    console.log('Search results:', results);
    
    return results;
  }

  async getDocumentCount() {
    return await count(this.orama);
  }
  async insert(document: any ){
    await insert(this.orama , document);
    await this.saveIndex();
  }

  async rebuildIndex() {
    console.log('🔄 Rebuilding Orama index for account:', this.accountId);
    
    // Create fresh index
    this.orama = await create({
      schema: {
        subject: "string",
        body: "string",
        rawBody: "string",
        from: "string",
        to: "string[]",
        sentAt: "string",
        threadId: "string",
      },
    });

    // Get all emails for this account from database
    const emails = await db.email.findMany({
      where: {
        thread: {
          accountId: this.accountId,
        },
      },
      include: {
        from: true,
        to: true,
      },
    });

    console.log(`📧 Found ${emails.length} emails to index`);

    // Insert all emails into the index
    for (const email of emails) {
      try {
        await insert(this.orama, {
          subject: email.subject,
          body: email.body || '',
          rawBody: email.bodySnippet || '',
          from: email.from.address,
          to: email.to.map((to) => to.address),
          sentAt: email.sentAt.toLocaleString(),
          threadId: email.threadId,
        });
      } catch (error) {
        console.error(`❌ Failed to index email ${email.id}:`, error);
      }
    }

    await this.saveIndex();
    const docCount = await count(this.orama);
    console.log(`✅ Rebuilt index with ${docCount} documents`);
    
    return docCount;
  }
}

