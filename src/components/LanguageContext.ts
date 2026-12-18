import { createContext } from 'react';
import { TRANSLATIONS } from '../utils/i18n';

export const LanguageContext = createContext(TRANSLATIONS.en);
