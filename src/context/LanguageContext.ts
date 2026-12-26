import { createContext } from 'react';
import { TRANSLATIONS } from '../lib/i18n';

export const LanguageContext = createContext(TRANSLATIONS.en);
