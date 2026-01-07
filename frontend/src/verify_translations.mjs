import fs from 'fs';
import path from 'path';

// Load the translations file
const translationsPath = path.resolve('C:/Users/SILICON/Desktop/new/frontend/src/utils/translations.js');

try {
    const fileContent = fs.readFileSync(translationsPath, 'utf8');

    // We need to execute the file to get the object, but it's an ES module exporting 'translations'.
    // We can try to import it dynamically.
    const translations = (await import('file:///' + translationsPath)).translations;

    console.log('Successfully loaded translations object.');

    const languages = Object.keys(translations);
    console.log(`Found languages: ${languages.join(', ')}`);

    const enKeys = getKeys(translations.en);
    console.log(`English keys count: ${enKeys.length}`);

    let allConsistent = true;

    for (const lang of languages) {
        if (lang === 'en') continue;

        const langKeys = getKeys(translations[lang]);
        console.log(`${lang} keys count: ${langKeys.length}`);

        if (langKeys.length !== enKeys.length) {
            console.error(`Mismatch in key count for ${lang}! Expected ${enKeys.length}, got ${langKeys.length}`);
            allConsistent = false;

            // Find missing keys
            const missing = enKeys.filter(k => !langKeys.includes(k));
            if (missing.length > 0) console.error(`Missing keys in ${lang}:`, missing.slice(0, 5));

            // Find extra keys
            const extra = langKeys.filter(k => !enKeys.includes(k));
            if (extra.length > 0) console.error(`Extra keys in ${lang}:`, extra.slice(0, 5));
        }
    }

    if (allConsistent) {
        console.log('All translations seem consistent structure-wise.');
    } else {
        console.error('Translation consistency check FAILED.');
        process.exit(1);
    }

} catch (error) {
    console.error('Error verifying translations:', error);
    process.exit(1);
}

function getKeys(obj, prefix = '') {
    let keys = [];
    for (const key in obj) {
        if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
            keys = keys.concat(getKeys(obj[key], prefix + key + '.'));
        } else {
            keys.push(prefix + key);
        }
    }
    return keys;
}
