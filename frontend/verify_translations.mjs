import { translations } from './src/utils/translations.js';

const languages = Object.keys(translations);
const baseLang = 'en';
const baseKeys = getKeys(translations[baseLang]);

console.log(`Base language: ${baseLang} has ${baseKeys.length} keys.`);

let hasError = false;

languages.forEach(lang => {
    if (lang === baseLang) return;

    const langKeys = getKeys(translations[lang]);
    const missingKeys = baseKeys.filter(key => !langKeys.includes(key));

    if (missingKeys.length > 0) {
        hasError = true;
        console.error(`\n[${lang}] Missing ${missingKeys.length} keys:`);
        missingKeys.forEach(key => console.error(`  - ${key}`));
    } else {
        console.log(`\n[${lang}] Checks out OK (${langKeys.length} keys).`);
    }
});

function getKeys(obj, prefix = '') {
    return Object.keys(obj).reduce((res, el) => {
        if (Array.isArray(obj[el])) {
            return res; // arrays are leaf nodes for this check usually, or we can check length
        } else if (typeof obj[el] === 'object' && obj[el] !== null) {
            return [...res, ...getKeys(obj[el], prefix + el + '.')];
        }
        return [...res, prefix + el];
    }, []);
}

if (hasError) {
    process.exit(1);
} else {
    console.log("\nAll translations seem consistent structure-wise.");
}
