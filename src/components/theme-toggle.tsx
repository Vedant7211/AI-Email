import React from 'react'
import { useTheme } from 'next-themes';
import { Button } from './ui/button';
import { SunIcon } from 'lucide-react';
import { MoonIcon } from 'lucide-react';

const ThemeToggle = () => {
  const {theme, setTheme} = useTheme();
  const toggleTheme = () => {
    if (theme === 'dark') {
      setTheme('light');
    } else {
      setTheme('dark');
    }
  };
  return (
    <Button variant={'outline'} size = 'icon' onClick={toggleTheme}>
      <SunIcon className ='h-1.2rem w-1.2rem rotate-0 scale-100 transition-all dark:rotate-90 dark:scale-0' />
      <MoonIcon className = 'h-1.2rem w-1.2rem rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100'/>
    </Button>
  )
}

export default ThemeToggle