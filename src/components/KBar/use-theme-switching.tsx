import React from 'react'
import {useTheme} from 'next-themes';
import { useRegisterActions } from 'kbar';

const useThemeSwitching = () => {
    const {theme, setTheme} = useTheme();
    const toggleTheme = () => {
      setTheme(theme === 'dark' ? 'light' : 'dark')
    };

    const themeAction = [{
        id: 'themeAction',
        name: 'Toggle Theme',
        perform: toggleTheme,
        shortcut: ['t' , 't'],
        section: 'Theme',
        subtitle: 'Toggle between dark and light mode',
    },{
        id: 'setLightTheme',
        name: 'set light theme ',
        section: 'Theme',
        perform: () => setTheme('light'),
    },{
        id: 'setDarkTheme',
        name: 'set dark theme ',
        section: 'Theme',
        perform: () => setTheme('dark'),
    }
]

useRegisterActions(themeAction , [theme]);
}

export default useThemeSwitching