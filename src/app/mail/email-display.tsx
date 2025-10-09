import useThreads from '@/hooks/use-threads'
import type { RouterOutputs } from '@/trpc/react'
import React from 'react'
import { cn } from '@/lib/utils'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { formatDistanceToNow } from 'date-fns'
import {Letter} from 'react-letter'

type props = {
    email : RouterOutputs['account']['getThreads'][0]['emails'][0]
}

const EmailDisplay = ({email} : props) => {
    const {account} = useThreads()
    const isMe = account?.email === email.from.address
  return (
    <div className = {
        cn('border rounded-md p-4 transition-all hover:translate-x-2', {
            'border-1-gray-900 border-1-4': isMe
        })
    } >

        <div className = 'flex items-center justify-between gap-2'>
            <div className = 'flex items-center justify-between gap-2'>
                {!isMe && (
                  <Avatar>
                    <AvatarImage alt={email.from.name ?? email.from.address} />
                    <AvatarFallback>
                      {email.from.name
                        ?.split(" ")
                        .map((chunk) => chunk[0])
                        .join("") ?? email.from.address[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                )}
                  <span className='font-medium'>
                    {isMe ? 'Me' : email.from.name}
                 </span>
            </div>
            <p className = 'text-xm text-muted-foreground'>
                {formatDistanceToNow(email.sentAt ?? new Date(), {
                    addSuffix: true
                })}
            </p>
        </div>
        <div className='h-4'></div>
        <Letter html={email?.body ?? ''} className = 'bg-white rounded-md p-4'/>
        
    </div>
  )
}

export default EmailDisplay 