import fs from 'fs';
import path from 'path';

const filePath = path.resolve('C:/Users/SILICON/Desktop/new/frontend/src/utils/translations.js');
let content = fs.readFileSync(filePath, 'utf8');

// French About Regex
// Look for About title after French context
const frContext = 'feature6Desc: "Localisez et connectez-vous avec des cliniques vétérinaires près de chez vous.",';
const englishAboutRegex = /\s*\/\/ About Us Section\s*aboutTitle: "About Us",\s*aboutSubtitle: "Revolutionizing Pet Healthcare with AI",\s*aboutText1: "[^"]+",\s*aboutText2: "[^"]+",\s*aboutText3: "[^"]+",\s*ourMission: "Our Mission",\s*ourMissionText: "[^"]+",\s*ourVision: "Our Vision",\s*ourVisionText: "[^"]+",/;

const frenchAbout = `
        // About Us Section
        aboutTitle: "À Propos de Nous",
        aboutSubtitle: "Révolutionner les Soins de Santé Animale avec l'IA",
        aboutText1: "Skin Intel PetCare AI est une plateforme de pointe dédiée à l'amélioration de la santé et du bien-être des animaux grâce à une technologie innovante.",
        aboutText2: "Notre mission est de rendre les soins vétérinaires de qualité accessibles à tous les propriétaires d'animaux en combinant l'intelligence artificielle avec l'expertise vétérinaire professionnelle.",
        aboutText3: "Nous croyons que chaque animal mérite les meilleurs soins possibles, et notre plateforme comble le fossé entre les propriétaires et les professionnels vétérinaires.",
        ourMission: "Notre Mission",
        ourMissionText: "Fournir des solutions de soins de santé accessibles, précises et abordables utilisant la technologie IA, garantissant que chaque animal reçoive une attention médicale opportune.",
        ourVision: "Notre Vision",
        ourVisionText: "Devenir la première plateforme mondiale de soins de santé animale alimentée par l'IA, approuvée par des millions de propriétaires et de professionnels.",`;

const germanAbout = `
        // About Us Section
        aboutTitle: "Über uns",
        aboutSubtitle: "Revolutionierung der Haustiergesundheit mit KI",
        aboutText1: "Skin Intel PetCare AI ist eine hochmoderne Plattform, die sich der Verbesserung der Gesundheit und des Wohlbefindens von Haustieren durch innovative Technologie widmet.",
        aboutText2: "Unsere Mission ist es, qualitativ hochwertige tierärztliche Versorgung für jeden Tierhalter zugänglich zu machen, indem wir künstliche Intelligenz mit professioneller tierärztlicher Expertise kombinieren.",
        aboutText3: "Wir glauben, dass jedes Haustier die bestmögliche Pflege verdient, und unsere Plattform überbrückt die Lücke zwischen Tierhaltern und Veterinärprofis.",
        ourMission: "Unsere Mission",
        ourMissionText: "Bereitstellung zugänglicher, genauer und erschwinglicher Gesundheitslösungen für Haustiere mithilfe von KI-Technologie, um sicherzustellen, dass jedes Haustier rechtzeitig medizinische Aufmerksamkeit erhält.",
        ourVision: "Unsere Vision",
        ourVisionText: "Die weltweit führende KI-gestützte Haustiergesundheitsplattform zu werden, der Millionen von Tierhaltern und Veterinärprofis vertrauen.",`;

// German Diseases Regex
const deDiseasesContext = 'errorAnalysis: "Analyse fehlgeschlagen. Bitte versuchen Sie es erneut.",';
const englishDiseasesRegex = /\s*diseases: \{\s*Demodicosis: \{ description: "A skin disease caused by microscopic mites\. Causes hair loss and inflammation\.", treatment: "Medicated dips or oral medication as prescribed\." \},[\s\S]*?Ringworm: \{ description: "Fungal infection forming rings\.", treatment: "Antifungal treatment\." \}\s*\}/;

const germanDiseases = `
            diseases: {
                Demodicosis: { description: "Eine Hauterkrankung verursacht durch mikroskopische Milben. Verursacht Haarausfall und Entzündung.", treatment: "Medizinische Bäder oder orale Medikamente wie verschrieben." },
                Dermatitis: { description: "Entzündung der Haut. Verursacht Juckreiz und Rötung.", treatment: "Topische Cremes und Vermeidung von Allergenen." },
                Earmites: { description: "Milben, die in den Ohren leben. Verursacht Kopfschütteln und Kratzen.", treatment: "Ohrentropfen und Reinigung." },
                Flea: { description: "Parasitische Insekten. Verursacht starken Juckreiz.", treatment: "Floh- & Zeckenprävention." },
                "Foot and mouth diseases": { description: "Viruskrankheit, die Hufe und Maul betrifft.", treatment: "Quarantäne und unterstützende Pflege. Sofort Tierarzt konsultieren." },
                "Fungal infection": { description: "Infektion durch Pilze wie Ringelflechte.", treatment: "Antimykotische Cremes oder orale Medikamente." },
                Hotspots: { description: "Akute feuchte Dermatitis. Schmerzhaft und juckend.", treatment: "Reinigung des Bereichs und topische Medikamente." },
                Lumpy: { description: "Lumpy-Skin-Krankheit Virus.", treatment: "Unterstützende Pflege und Impfung." },
                Mange: { description: "Hautkrankheit verursacht durch Milben.", treatment: "Skabizide und antiparasitäre Medikamente." },
                Ringworm: { description: "Pilzinfektion, die Ringe bildet.", treatment: "Antimykotische Behandlung." }
            }`;

function replaceWithRegexAfterContext(fileContent, context, regex, replace) {
    const contextIndex = fileContent.indexOf(context);
    if (contextIndex === -1) {
        console.error(`Context not found: ${context.substring(0, 30)}...`);
        return fileContent;
    }

    const part1 = fileContent.substring(0, contextIndex + context.length);
    const part2 = fileContent.substring(contextIndex + context.length);

    const match = part2.match(regex);
    if (!match) {
        console.error(`Regex NOT matched after context: ${context.substring(0, 20)}...`);
        console.log(`First 200 chars of part2: ${part2.substring(0, 200)}`);
        return fileContent;
    }

    // Replace the matched string with replacement
    const newPart2 = part2.replace(regex, replace);
    console.log(`Replaced content after context: ${context.substring(0, 20)}`);
    return part1 + newPart2;
}

console.log('Starting translations update with Regex...');

// 1. French About
// Need to find the context 'feature6Desc' for French
content = replaceWithRegexAfterContext(content, frContext, englishAboutRegex, frenchAbout);

// 2. German About
// Need to find context for German
const deContext = 'feature6Desc: "Finden und kontaktieren Sie Tierkliniken in Ihrer Nähe.",';
content = replaceWithRegexAfterContext(content, deContext, englishAboutRegex, germanAbout);

// 3. German Diseases
content = replaceWithRegexAfterContext(content, deDiseasesContext, englishDiseasesRegex, germanDiseases);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Translations updated successfully.');
