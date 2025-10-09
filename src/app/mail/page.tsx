"use client";
import React from 'react'
import dynamic from 'next/dynamic';
import ThemeToggle from '@/components/theme-toggle';
import ComposeButton from './compose-button';
import { SyncButton } from './sync-button';

const Mail = dynamic(() => { return import('./mail') } ,{
  ssr: false  
});

const page = () => {
  return (
    <>
     <div className='absolute bottom-4 left-4 flex flex-col gap-2'>
      <SyncButton/>
      <ThemeToggle/>
      <ComposeButton/>
    </div>
    <Mail
    defaultLayout={[20, 32, 48]}
    navCollapsedSize={4}
    defaultIsCollapsed={false}/>
    </>
  )
}

export default page