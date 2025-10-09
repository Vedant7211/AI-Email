"use client ";
import { Input } from "@/components/ui/input";
import { Search, Loader2 } from "lucide-react";
import react from "react";
import { useState } from "react";
import { useAtom, atom } from "jotai";
import useThreads from "@/hooks/use-threads";

export const searchValueAtom = atom<string>("");
export const isSearchingAtom = atom<boolean>(false);

export const SearchBar = () => {
  const [searchvalue, setSearchvalue] = useAtom(searchValueAtom);
  const { threads , threadId } = useThreads();
  const thread = threads?.find((thread) => thread.id === threadId);
  const { isFetching } = useThreads();
  const [isSearching, setIsSearching] = useAtom(isSearchingAtom);
  const handleBlur = () => {
    if(searchvalue !== "") return;
    setIsSearching(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    console.log('Search input changed:', value);
    setSearchvalue(value);
    setIsSearching(value.length > 0);
    console.log('isSearching set to:', value.length > 0);
  };

  return (
    <div className="relative m-4">
      <Search className="text-muted-foreground absolute top-2.5 left-2 size-4" />
      <Input
        placeholder="Search... "
        className="pl-8"
        value={searchvalue}
        onChange={handleInputChange}
        onBlur={handleBlur}
      />
      <div className="item-center absolute top-2.5 right-2 flex gap-2">
        {isFetching && (
          <Loader2 className="text-muted-foreground absolute top-2.5 right-2 size-4" />
        )}
      </div>
    </div>
  );
};

