export const diseaseData = {
    "dermatitis": {
        overview: "Dermatitis is a general term for skin inflammation, often caused by allergies or irritants. It results in red, itchy, and swollen skin.",
        symptoms: [
            "Redness and swelling",
            "Itching",
            "Crusting or scaling",
            "Blisters"
        ],
        treatment: {
            topical: [
                "Anti-inflammatory creams",
                "Aloe vera or oatmeal baths"
            ],
            systemic: [],
            precautions: [
                "Identify and avoid allergens",
                "Keep skin clean"
            ]
        },
    },
    "fungal infection": {
        overview: "Fungal infections can affect skin, hair, and nails, causing hair loss and scaly skin.",
        symptoms: [
            "Circular hair loss",
            "Scaly, crusty skin",
            "Itching"
        ],
        treatment: {
            topical: ["Antifungal creams", "Medicated shampoos"],
            systemic: [],
            precautions: ["Wash bedding", "Isolate if contagious"]
        }
    },
    "hotspots": {
        overview: "Hot spots (acute moist dermatitis) are red, inflamed skin lesions that appear quickly and are painful and itchy.",
        symptoms: [
            "Red, inflamed lesion",
            "Moist, oozing skin",
            "Pain and itching",
            "Hair loss at site"
        ],
        treatment: {
            topical: ["Clean area", "Antibiotic/steroid spray"],
            systemic: [],
            precautions: ["Prevent licking/scratching (E-collar)"]
        }
    },
    "ringworm": {
        overview: "Ringworm is a common, contagious fungal (dermatophyte fungi) skin infection that causes itchy, red, ring-shaped rashes. It thrives in warm, moist areas and spreads through skin-to-skin contact or contaminated objects.",
        symptoms: [
            "Ring-shaped rashes (red and itchy)",
            "Hair loss (sometimes needing trimming)",
            "Affects scalp, feet, groin, nails",
            "Itching"
        ],
        diagnosticTests: [
            "Microscopy of skin scrapings",
            "Visual check for ring-like pattern"
        ],
        treatment: {
            topical: [
                "Trim affected hair to facilitate treatment.",
                "Topical antifungal cream, ointment, or medicated shampoo.",
                "Medicated baths (sometimes twice a week)."
            ],
            systemic: [
                {
                    drug: "Itraconazole",
                    species: "Cats",
                    dosage: "5 mg/kg, once daily",
                    schedule: "Week on/week off for 3-4 cycles",
                    notes: "Liquid solution preferred. Compounded versions often have poor bioavailability."
                },
                {
                    drug: "Itraconazole",
                    species: "Dogs",
                    dosage: "5–10 mg/kg, once daily",
                    schedule: "Until cured (typically 4-6+ weeks)",
                    notes: "Give with fatty meal to enhance absorption."
                },
                {
                    drug: "Terbinafine",
                    species: "Cats",
                    dosage: "10–30 mg/kg, once daily",
                    schedule: "Until cured (or 30-40 mg/kg daily for 3 weeks)",
                    notes: "Well-tolerated. Can be given with food."
                },
                {
                    drug: "Terbinafine",
                    species: "Dogs",
                    dosage: "30–40 mg/kg, once daily",
                    schedule: "Until cured",
                    notes: "Daily dosing needed as it doesn't persist in skin as long."
                }
            ]
        },
        precautions: [
            "Always wear gloves when handling infected animals.",
            "Isolate the affected animal.",
            "Scrub bowls and toys in hot, soapy water.",
            "Vacuum and wash bedding/furnishings daily.",
            "Deep clean environment twice a week."
        ]
    },
    "mange": { // Mapping for "Sarcoptic Mange" as user labeled it "Sarcoptic Mange" but model might say "Mange". I should cover both or map key. assuming "Mange" covers Sarcoptic for now or user specific mapping. 
        // User provided logic for Sarcoptic vs Demodectic. I will store both and logic in component.
        // Let's store "Sarcoptic Mange" specifically.
        isGeneric: true, // Marker to check logic
        variants: ["Sarcoptic Mange", "Demodicosis"]
    },
    "sarcoptic mange": {
        overview: "Sarcoptic mange (Canine Scabies) is a highly contagious skin disease caused by burrowing mites, leading to intense itching, hair loss, and crusting.",
        symptoms: [
            "Intense itching (pruritus)",
            "Hair loss (irregular patches)",
            "Redness, rashes, inflamed skin",
            "Yellow, crusty scabs or thick skin",
            "Restlessness, weight loss"
        ],
        diagnosticTests: [
            "Microscopy of skin scrapings"
        ],
        treatment: {
            topical: [
                "Trim affected hair.",
                "Medicated shampoos (antiseborrheic) to remove crusts.",
                "Lime sulfur or amitraz dips (in some species)."
            ],
            systemic: [
                {
                    drug: "Ivermectin",
                    species: "Dogs",
                    dosage: "0.2–0.4 mg/kg (Sarcoptes)",
                    schedule: "Weekly for 3-4 treatments",
                    notes: "CONTRAINDICATED in Collies/Shelties (neurotoxicity). Requires vet supervision."
                },
                {
                    drug: "Ivermectin",
                    species: "Cats",
                    dosage: "0.2–0.3 mg/kg",
                    schedule: "SC every 2 weeks for 2-3 treatments",
                    notes: "Generally safe at appropriate doses."
                },
                {
                    drug: "Selamectin",
                    species: "Dogs & Cats",
                    dosage: "Minimum 6 mg/kg",
                    schedule: "Monthly spot-on application (1-2 doses)",
                    notes: "Topical spot-on."
                }
            ]
        },
        precautions: [
            "Wear gloves.",
            "Isolate affected animal.",
            "Sanitize bowls, toys, bedding daily.",
            "Deep clean carpets/environment."
        ]
    },
    "demodicosis (demodectic mange)": { // Demodectic Mange
        overview: "Demodicosis (Red Mange) is caused by an overpopulation of Demodex mites, often triggered by a compromised immune system. Unlike Sarcoptic, it is generally not intensely itchy unless infected.",
        symptoms: [
            "Hair loss (patches on face, eyes, paws)",
            "Redness (Erythema)",
            "Scaling and crusting",
            "Blackheads and pustules (bumps)",
            "Mild or absent itching (unless infected)"
        ],
        diagnosticTests: [
            "Skin scraping under microscope"
        ],
        treatment: {
            topical: [
                "Trim affected hair.",
                "Medicated shampoos (antiseborrheic)."
            ],
            systemic: [
                {
                    drug: "Ivermectin",
                    species: "Dogs",
                    dosage: "0.3–0.6 mg/kg daily",
                    schedule: "Until two negative skin scrapings",
                    notes: "CONTRAINDICATED in Collies/Shelties. Daily dosing."
                }
            ]
        },
        precautions: [
            "Boost immune system.",
            "General hygiene precautions."
        ]
    },
    "lumpy": { // Lumpy Skin Disease
        overview: "Lumpy Skin Disease (LSD) is an infectious viral disease of cattle and buffalo characterized by nodules on the skin. It has high morbidity.",
        symptoms: [
            "Multiple firm circumscribed nodules on skin",
            "Intermittent fever",
            "General depression / Disinclination to move",
            "Secretion from nose and mouth"
        ],
        diagnosticTests: [
            "Confirmation of virus antigen by lab",
            "Visual check for nodules"
        ],
        treatment: {
            note: "Viral disease, no cure. Supportive treatment only.",
            systemic: [
                {
                    drug: "Flunixin meglumine",
                    species: "Cattle/Buffalo",
                    dosage: "30ml injection (I/V)",
                    schedule: "Daily for 3 days",
                    notes: "For Fever / Inflammation"
                },
                {
                    drug: "Oxytetracycline",
                    species: "Cattle/Buffalo",
                    dosage: "20 ml injection (I/V)",
                    schedule: "Daily for 3 days",
                    notes: "For secondary bacterial infection"
                },
                {
                    drug: "ADEK Vitamins",
                    species: "Cattle/Buffalo",
                    dosage: "15 ml injection (I/V)",
                    schedule: "Daily for 3 days",
                    notes: "Body support / Immunity"
                }
            ]
        },
        precautions: [
            "Use insecticides/fly repellents daily.",
            "Fog cattle shed in evening.",
            "Remove stagnant water (mosquito control).",
            "Isolate sick animals.",
            "Vaccinate."
        ]
    },
    "foot and mouth diseases": {
        overview: "Foot and Mouth Disease (FMD) is a highly contagious viral disease affecting cloven-hoofed animals (cattle, sheep, pigs).",
        symptoms: [
            "Painful blisters on feet and mouth",
            "Fever",
            "Drooling",
            "Lameness",
            "Reduced productivity"
        ],
        diagnosticTests: [
            "ELISA (Laboratory detection)",
            "Visual check for blisters"
        ],
        treatment: {
            topical: [
                "Clean mouth/tongue/hoof lesions with antiseptic (saline, dilute citric acid, alum).",
                "Apply protective ointments/bandages to wounds."
            ],
            systemic: [
                {
                    drug: "Flunixin meglumine",
                    species: "Large Animals",
                    dosage: "30ml injection (I/V)",
                    schedule: "Daily for 3 days",
                    notes: "For Fever"
                },
                {
                    drug: "Oxytetracycline",
                    species: "Large Animals",
                    dosage: "20 ml injection (I/V)",
                    schedule: "Daily for 3 days",
                    notes: "For Infection"
                },
                {
                    drug: "ADEK Vitamins",
                    species: "Large Animals",
                    dosage: "15 ml injection (I/V)",
                    schedule: "Daily for 3 days",
                    notes: "Body support"
                }
            ]
        },
        precautions: [
            "Separate sick animals.",
            "Provide soft, digestible food.",
            "Keep pens clean/dry (rubber sheets for lame animals).",
            "Vaccinate."
        ]
    },
    "flea": { // Flea Infection
        overview: "Flea infection causes intense itching, scratching, and red skin, often with visible 'flea dirt'. Severe infestations can cause anemia.",
        symptoms: [
            "Excessive scratching/biting (tail, back legs, neck)",
            "Redness, bumps, scabs",
            "Bald patches (Alopecia)",
            "Visible fleas or 'flea dirt' (black specks)"
        ],
        diagnosticTests: [
            "Presence of fleas/dirt",
            "Microscopy"
        ],
        treatment: {
            topical: [
                "Trim hairs around infestation.",
                "Bath with anti-lice/flea shampoo twice a week.",
                "Clean with antiseptic.",
                "Apply anti-inflammatory/antibiotic cream."
            ],
            systemic: [
                {
                    drug: "Ivermectin",
                    species: "General",
                    dosage: "1ml for 50kg (I/M)",
                    schedule: "Weekly for 3 weeks",
                    notes: "For flea control"
                },
                {
                    drug: "Decatron",
                    species: "General",
                    dosage: "1 ml for 20 kg (I/M)",
                    schedule: "Every 3 days (max 3 times)",
                    notes: "Anti-inflammatory"
                },
                {
                    drug: "ADEK Vitamins",
                    species: "General",
                    dosage: "1ml for 20 kg",
                    schedule: "Weekly for 3 weeks",
                    notes: "Support"
                }
            ]
        },
        precautions: [
            "Isolate animal.",
            "Wear gloves.",
            "Deep clean environment twice a week.",
            "Vacuum daily."
        ]
    },
    "earmites": {
        overview: "Ear mites (Otodectes cynotis) are tiny parasites causing intense itching, dark discharge, and head shaking.",
        symptoms: [
            "Head shaking",
            "Itchy, red ears",
            "Dark 'coffee ground' discharge",
            "Ear odor",
            "Head tilt"
        ],
        diagnosticTests: [
            "Ear cytology",
            "Visual check for debris"
        ],
        treatment: {
            topical: [
                "Clean ear of debris.",
                "Ear drops (Ivermectin/Selamectin): 3 drops every 6 hours for 4 weeks."
            ],
            systemic: [
                {
                    drug: "Ivermectin",
                    species: "General",
                    dosage: "1 ml for 50kg (I/M)",
                    schedule: "Every 3 months",
                    notes: "Protection"
                },
                {
                    drug: "Oxidil",
                    species: "General",
                    dosage: "3ml (I/M)",
                    schedule: "Daily for 3 days",
                    notes: "Treatment"
                },
                {
                    drug: "Decatron",
                    species: "General",
                    dosage: "1 ml for 30kg (I/M)",
                    schedule: "As needed",
                    notes: "Anti-inflammatory"
                },
                {
                    drug: "ADEK Vitamins",
                    species: "General",
                    dosage: "1ml (I/M)",
                    schedule: "For 1 week",
                    notes: "Support"
                }
            ]
        },
        precautions: [
            "Avoid contact with infected animals.",
            "Clean ears regularly.",
            "Wash bedding in hot water.",
            "Vacuum frequently."
        ]
    }
};


