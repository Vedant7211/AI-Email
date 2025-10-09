
import useThreads from '@/hooks/use-threads';
import React, { useState } from 'react'
import Select from "react-select";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { api } from '@/trpc/react';
type props = {
  defaultValues?: { label: string; value: string }[];
  placeholder: string;
  label: string;

  onChange: (values: { label: string; value: string }[]) => void;
  value: { label: string; value: string }[];
};

const TagInput = (props: props) => {
    const {accountId} = useThreads()
    const {data: suggestions} = api.account.getSuggestions.useQuery({accountId})
    const [inputValue , setInputValue] = useState('')
    const options =suggestions?.map((suggestion) => 
        ({ label: (
            <span className='flex items-center gap-2'
            >
                <Avatar className="size-6">
                  <AvatarImage alt={suggestion.address} />
                  
                  <AvatarFallback className="text-xs">
                    
                    {
                    // @ts-ignore
                    suggestion.address[0]}
                  </AvatarFallback>
                </Avatar>
                {suggestion.address}
            </span>
        ),
             value: suggestion.address }))


   return (
     <div className="flex items-center rounded-md border">
       <span className="ml-3 text-sm text-gray-500">{props.label}</span>
       <Select
         value={props.value}
         // @ts-ignore
         onChange={props.onChange}
         placeholder={props.placeholder}
         // @ts-ignore
         classNames={{
           control: () => {
             return "!border-none !outline-none !ring-0 !shadow-none focus:border-none focus:outline-none focus:ring-0 focus:shadow-none dark:bg-transparent";
           },
           multiValue: () => {
             return "dark:!bg-gray-700";
           },
           multiValueLabel: () => {
             return "dark:text-white dark:bg-gray-700 rounded-md";
           },
         }}
         // @ts-ignore

         options={
           inputValue
             ? // @ts-ignore
               options?.concat({ label: inputValue, value: inputValue })
             : options
         }
       />
     </div>
   );
}

export default TagInput