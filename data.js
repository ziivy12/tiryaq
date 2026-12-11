/* ترياق — static reference data. Names map to the US (RxNorm/FDA) ingredient or brand used for lookup. */
window.TQ_DATA = (() => {
  // Arabic names (brands common in Oman/GCC + generics) → English search term understood by RxNorm
  const AR = {
    "بنادول": "paracetamol", "بانادول": "paracetamol", "بنادول اكسترا": "acetaminophen and caffeine", "بنادول إكسترا": "acetaminophen and caffeine",
    "بنادول نايت": "acetaminophen and diphenhydramine", "أدول": "paracetamol", "ادول": "paracetamol", "فيفادول": "paracetamol", "تايلينول": "paracetamol",
    "باراسيتامول": "paracetamol", "باراسيتمول": "paracetamol", "أسيتامينوفين": "acetaminophen",
    "بروفين": "ibuprofen", "بروفن": "ibuprofen", "أدفيل": "ibuprofen", "ادفيل": "ibuprofen", "نوروفين": "ibuprofen", "إيبوبروفين": "ibuprofen", "ايبوبروفين": "ibuprofen",
    "فولتارين": "diclofenac", "كتافلام": "diclofenac", "ديكلوفيناك": "diclofenac", "موبيك": "meloxicam", "ميلوكسيكام": "meloxicam",
    "سيليبركس": "celecoxib", "سيليكوكسيب": "celecoxib", "نابروكسين": "naproxen", "نابروسين": "naproxen", "أسبرين": "aspirin", "اسبرين": "aspirin", "أسبوسيد": "aspirin", "جوسبرين": "aspirin",
    "ترامال": "tramadol", "ترامادول": "tramadol", "ليريكا": "pregabalin", "بريجابالين": "pregabalin", "نيورونتين": "gabapentin", "جابابنتين": "gabapentin",
    "أوجمنتين": "amoxicillin and clavulanate", "اوجمنتين": "amoxicillin and clavulanate", "أوجمنتين ": "amoxicillin and clavulanate", "أموكسيل": "amoxicillin", "اموكسيل": "amoxicillin",
    "أموكسيسيلين": "amoxicillin", "اموكسيسيلين": "amoxicillin", "زيثروماكس": "azithromycin", "أزيثروميسين": "azithromycin", "ازيثروميسين": "azithromycin",
    "كلاسيد": "clarithromycin", "كلاريثروميسين": "clarithromycin", "سيبروباي": "ciprofloxacin", "سيبرو": "ciprofloxacin", "سيبروفلوكساسين": "ciprofloxacin",
    "تافانيك": "levofloxacin", "ليفوفلوكساسين": "levofloxacin", "فلاجيل": "metronidazole", "ميترونيدازول": "metronidazole", "زينات": "cefuroxime", "سيفوروكسيم": "cefuroxime",
    "كيفلكس": "cephalexin", "سيفالكسين": "cephalexin", "دوكسيسيكلين": "doxycycline", "نيتروفورانتوين": "nitrofurantoin",
    "كلاريتين": "loratadine", "لوراتادين": "loratadine", "زيرتك": "cetirizine", "سيتريزين": "cetirizine", "تلفاست": "fexofenadine", "فيكسوفينادين": "fexofenadine",
    "أريوس": "desloratadine", "اريوس": "desloratadine", "ديسلوراتادين": "desloratadine", "زايزال": "levocetirizine", "ليفوسيتريزين": "levocetirizine", "بينادريل": "diphenhydramine",
    "نيكسيوم": "esomeprazole", "إيزوميبرازول": "esomeprazole", "لوسك": "omeprazole", "أوميبرازول": "omeprazole", "اوميبرازول": "omeprazole",
    "كونترولوك": "pantoprazole", "بانتوبرازول": "pantoprazole", "بانتوزول": "pantoprazole", "لانزور": "lansoprazole", "لانسوبرازول": "lansoprazole", "فاموتيدين": "famotidine",
    "إيموديوم": "loperamide", "ايموديوم": "loperamide", "لوبيراميد": "loperamide", "دولكولاكس": "bisacodyl", "بيساكوديل": "bisacodyl", "ميتوكلوبراميد": "metoclopramide", "بريمبران": "metoclopramide",
    "أوندانسيترون": "ondansetron", "زوفران": "ondansetron",
    "جلوكوفاج": "metformin", "قلوكوفاج": "metformin", "ميتفورمين": "metformin", "أماريل": "glimepiride", "اماريل": "glimepiride", "جليميبرايد": "glimepiride",
    "جانوفيا": "sitagliptin", "سيتاجليبتين": "sitagliptin", "جانوميت": "sitagliptin and metformin", "جارديانس": "empagliflozin", "إمباغليفلوزين": "empagliflozin",
    "فورسيجا": "dapagliflozin", "داباجليفلوزين": "dapagliflozin", "أوزمبيك": "semaglutide", "اوزمبيك": "semaglutide", "سيماجلوتايد": "semaglutide", "مونجارو": "tirzepatide",
    "إنسولين": "insulin", "انسولين": "insulin", "لانتوس": "insulin glargine", "نوفورابيد": "insulin aspart", "جليبنكلاميد": "glyburide", "دياميكرون": "gliclazide",
    "ليبيتور": "atorvastatin", "أتورفاستاتين": "atorvastatin", "اتورفاستاتين": "atorvastatin", "كريستور": "rosuvastatin", "روزوفاستاتين": "rosuvastatin",
    "زوكور": "simvastatin", "سيمفاستاتين": "simvastatin", "إيزيتيميب": "ezetimibe",
    "كونكور": "bisoprolol", "بيسوبرولول": "bisoprolol", "تينورمين": "atenolol", "أتينولول": "atenolol", "بروبرانولول": "propranolol", "إندرال": "propranolol", "كارفيديلول": "carvedilol",
    "نورفاسك": "amlodipine", "أملوديبين": "amlodipine", "املوديبين": "amlodipine", "كوزار": "losartan", "لوسارتان": "losartan", "ديوفان": "valsartan", "فالسارتان": "valsartan",
    "ميكارديس": "telmisartan", "تيلميسارتان": "telmisartan", "كاندسارتان": "candesartan", "أتاكاند": "candesartan", "إنالابريل": "enalapril", "ليسينوبريل": "lisinopril", "راميبريل": "ramipril", "تريتاس": "ramipril",
    "لازكس": "furosemide", "فوروسيميد": "furosemide", "ألداكتون": "spironolactone", "سبيرونولاكتون": "spironolactone", "هيدروكلوروثيازيد": "hydrochlorothiazide", "إنداباميد": "indapamide",
    "بلافيكس": "clopidogrel", "كلوبيدوقريل": "clopidogrel", "كلوبيدوجريل": "clopidogrel", "كومادين": "warfarin", "وارفارين": "warfarin", "إليكويس": "apixaban", "اليكويس": "apixaban",
    "أبيكسابان": "apixaban", "زاريلتو": "rivaroxaban", "ريفاروكسابان": "rivaroxaban", "براداكسا": "dabigatran", "نيتروجليسرين": "nitroglycerin", "ديجوكسين": "digoxin",
    "يوثيروكس": "levothyroxine", "إلتروكسين": "levothyroxine", "التروكسين": "levothyroxine", "ثيروكسين": "levothyroxine", "ليفوثيروكسين": "levothyroxine", "كاربيمازول": "carbimazole",
    "فنتولين": "albuterol", "فينتولين": "albuterol", "سالبوتامول": "albuterol", "سيريتايد": "fluticasone and salmeterol", "سيمبيكورت": "budesonide and formoterol",
    "سنجولير": "montelukast", "سينغولير": "montelukast", "مونتيلوكاست": "montelukast", "بلميكورت": "budesonide",
    "بريدنيزولون": "prednisolone", "بريدنيزون": "prednisone", "ديكساميثازون": "dexamethasone", "هيدروكورتيزون": "hydrocortisone",
    "زولوفت": "sertraline", "سيرترالين": "sertraline", "سيبرالكس": "escitalopram", "إسيتالوبرام": "escitalopram", "بروزاك": "fluoxetine", "فلوكسيتين": "fluoxetine",
    "باكسيل": "paroxetine", "باروكسيتين": "paroxetine", "سيمبالتا": "duloxetine", "دولوكستين": "duloxetine", "إفيكسور": "venlafaxine", "فينلافاكسين": "venlafaxine",
    "زاناكس": "alprazolam", "ألبرازولام": "alprazolam", "فاليوم": "diazepam", "ديازيبام": "diazepam", "ريفوتريل": "clonazepam", "كلونازيبام": "clonazepam",
    "سيروكويل": "quetiapine", "كيتيابين": "quetiapine", "ريسبردال": "risperidone", "ريسبيريدون": "risperidone", "أولانزابين": "olanzapine", "أبيليفاي": "aripiprazole",
    "تيجريتول": "carbamazepine", "كاربامازيبين": "carbamazepine", "ديباكين": "valproate", "فالبروات": "valproate", "كيبرا": "levetiracetam", "ليفيتيراسيتام": "levetiracetam", "لاميكتال": "lamotrigine",
    "ريتالين": "methylphenidate", "كونسيرتا": "methylphenidate", "ميثيلفينيديت": "methylphenidate",
    "فياجرا": "sildenafil", "سيلدينافيل": "sildenafil", "سياليس": "tadalafil", "تادالافيل": "tadalafil",
    "زيلوريك": "allopurinol", "ألوبيورينول": "allopurinol", "كولشيسين": "colchicine",
    "فلوكونازول": "fluconazole", "ديفلوكان": "fluconazole", "أسيكلوفير": "acyclovir", "زوفيراكس": "acyclovir", "فالتريكس": "valacyclovir",
    "فيتامين د": "cholecalciferol", "حمض الفوليك": "folic acid", "فوليك أسيد": "folic acid", "فوليك اسيد": "folic acid", "حديد": "ferrous sulfate", "كبريتات الحديد": "ferrous sulfate",
    "ميلاتونين": "melatonin", "أوتريفين": "xylometazoline", "اوتريفين": "xylometazoline", "أوكسي ميتازولين": "oxymetazoline",
    "مونيستات": "miconazole", "كانستين": "clotrimazole", "كلوتريمازول": "clotrimazole", "فيوسيدين": "fusidic acid", "بكتروبان": "mupirocin",
    "إيزوتريتينوين": "isotretinoin", "روكتان": "isotretinoin", "دوكسيلامين": "doxylamine",
  };

  // Pharmacologic classes (FDA EPC) → phrases labels use when they mention that class
  const CLASS_TERMS = [
    [/Nonsteroidal Anti-inflammatory/i, ["NSAID", "NSAIDs", "nonsteroidal anti-inflammatory", "non-steroidal anti-inflammatory"], "مضادات الالتهاب غير الستيرويدية"],
    [/Vitamin K Antagonist/i, ["anticoagulant", "anticoagulants", "anticoagulation", "blood thinner", "blood thinning", "thinning the blood", "warfarin", "coumarin"], "مضادات التخثر"],
    [/Factor Xa Inhibitor|Direct Thrombin Inhibitor/i, ["anticoagulant", "anticoagulants", "anticoagulation", "blood thinner", "blood thinning", "thinning the blood"], "مضادات التخثر"],
    [/Platelet Aggregation Inhibitor|P2Y12/i, ["antiplatelet", "platelet aggregation inhibitor", "platelet inhibitor"], "مضادات الصفائح"],
    [/Selective Serotonin Reuptake Inhibitor/i, ["SSRI", "SSRIs", "serotonin reuptake inhibitor", "serotonergic", "antidepressant"], "مضادات الاكتئاب SSRI"],
    [/Serotonin and Norepinephrine Reuptake Inhibitor/i, ["SNRI", "SNRIs", "serotonergic", "antidepressant"], "مضادات الاكتئاب SNRI"],
    [/Monoamine Oxidase Inhibitor/i, ["MAOI", "MAOIs", "monoamine oxidase inhibitor"], "مثبطات أكسيداز أحادي الأمين"],
    [/Tricyclic Antidepressant/i, ["tricyclic antidepressant", "tricyclic"], "مضادات الاكتئاب ثلاثية الحلقات"],
    [/Angiotensin Converting Enzyme Inhibitor/i, ["ACE inhibitor", "ACE inhibitors", "angiotensin converting enzyme", "angiotensin-converting enzyme"], "مثبطات الإنزيم المحول للأنجيوتنسين"],
    [/Angiotensin 2 Receptor Blocker/i, ["angiotensin receptor blocker", "angiotensin II receptor", "ARB", "ARBs"], "حاصرات مستقبلات الأنجيوتنسين"],
    [/Diuretic/i, ["diuretic", "diuretics"], "مدرات البول"],
    [/beta-Adrenergic Blocker|beta Adrenergic Blocker/i, ["beta blocker", "beta-blocker", "beta-blockers", "beta-adrenergic blocking", "beta adrenergic blocker"], "حاصرات بيتا"],
    [/Calcium Channel Blocker/i, ["calcium channel blocker", "calcium channel blockers"], "حاصرات قنوات الكالسيوم"],
    [/HMG-CoA Reductase Inhibitor/i, ["statin", "statins", "HMG-CoA reductase inhibitor"], "الستاتينات"],
    [/Corticosteroid/i, ["corticosteroid", "corticosteroids"], "الكورتيزون"],
    [/Sulfonylurea/i, ["sulfonylurea", "sulfonylureas", "insulin secretagogue"], "السلفونيل يوريا"],
    [/Insulin/i, ["insulin"], "الإنسولين"],
    [/Biguanide|Dipeptidyl Peptidase 4|Sodium-Glucose Cotransporter|GLP-1/i, ["antidiabetic", "hypoglycemic agent", "blood glucose lowering"], "أدوية السكري"],
    [/Proton Pump Inhibitor/i, ["proton pump inhibitor", "proton pump inhibitors", "PPI", "PPIs"], "مثبطات مضخة البروتون"],
    [/Histamine-2 Receptor Antagonist/i, ["H2 blocker", "H2-receptor antagonist", "H2 receptor antagonist"], "حاصرات H2"],
    [/Histamine-1 Receptor Antagonist/i, ["antihistamine", "antihistamines"], "مضادات الهيستامين"],
    [/Benzodiazepine/i, ["benzodiazepine", "benzodiazepines", "CNS depressant", "CNS depressants", "sedative"], "البنزوديازيبينات"],
    [/Opioid Agonist/i, ["opioid", "opioids", "narcotic", "CNS depressant", "CNS depressants"], "الأفيونات"],
    [/Macrolide/i, ["macrolide", "macrolides"], "الماكروليدات"],
    [/Quinolone/i, ["fluoroquinolone", "fluoroquinolones", "quinolone", "quinolones"], "الكينولونات"],
    [/Penicillin/i, ["penicillin", "penicillins"], "البنسلينات"],
    [/Tetracycline/i, ["tetracycline", "tetracyclines"], "التتراسايكلينات"],
    [/Cephalosporin/i, ["cephalosporin", "cephalosporins"], "السيفالوسبورينات"],
    [/Azole Antifungal/i, ["azole antifungal", "azole antifungals", "azoles"], "مضادات الفطريات الآزولية"],
    [/Atypical Antipsychotic|Typical Antipsychotic/i, ["antipsychotic", "antipsychotics", "neuroleptic"], "مضادات الذهان"],
    [/Anti-epileptic|Anticonvulsant/i, ["antiepileptic", "anticonvulsant", "anticonvulsants", "antiepileptic drugs"], "مضادات الصرع"],
    [/Phosphodiesterase 5 Inhibitor/i, ["PDE5 inhibitor", "PDE5 inhibitors", "phosphodiesterase type 5"], "مثبطات PDE5"],
    [/Nitrate Vasodilator/i, ["nitrate", "nitrates", "nitric oxide donor"], "النترات"],
    [/Central Nervous System Stimulant/i, ["CNS stimulant", "stimulant", "stimulants", "sympathomimetic"], "المنشطات"],
    [/Thyroid/i, ["thyroid hormone", "thyroid hormones", "levothyroxine"], "هرمونات الغدة الدرقية"],
    [/beta2-Adrenergic Agonist/i, ["beta-agonist", "beta2-agonist", "sympathomimetic"], "موسعات الشعب"],
  ];

  // Section metadata for the "original label" viewer
  const SECTIONS = {
    boxed_warning: "تحذير مُؤطَّر (أعلى درجات التحذير)", indications_and_usage: "دواعي الاستعمال", purpose: "الغرض",
    dosage_and_administration: "الجرعة وطريقة الاستعمال", dosage_forms_and_strengths: "الأشكال والتراكيز",
    contraindications: "موانع الاستعمال", do_not_use: "لا تستخدمه إذا", warnings_and_cautions: "التحذيرات والاحتياطات",
    warnings: "التحذيرات", precautions: "الاحتياطات", general_precautions: "احتياطات عامة", ask_doctor: "استشر الطبيب قبل الاستعمال إذا",
    ask_doctor_or_pharmacist: "استشر الطبيب أو الصيدلي إذا كنت تتناول", when_using: "أثناء الاستعمال", stop_use: "أوقف الاستعمال واستشر الطبيب إذا",
    adverse_reactions: "الآثار الجانبية", drug_interactions: "التداخلات الدوائية", use_in_specific_populations: "فئات خاصة",
    pregnancy: "الحمل", pregnancy_or_breast_feeding: "الحمل والرضاعة", lactation: "الرضاعة", nursing_mothers: "الأمهات المرضعات",
    pediatric_use: "الأطفال", geriatric_use: "كبار السن", overdosage: "الجرعة الزائدة", information_for_patients: "معلومات للمريض",
    patient_medication_information: "نشرة المريض", spl_patient_package_insert: "نشرة المريض", keep_out_of_reach_of_children: "يحفظ بعيداً عن الأطفال",
    other_safety_information: "معلومات أخرى", storage_and_handling: "التخزين", active_ingredient: "المادة الفعالة", spl_medguide: "دليل الدواء للمريض",
  };
  const SECTION_ORDER = Object.keys(SECTIONS);

  // Where to look for interaction evidence inside a label, and how strong that place is
  const IX_SECTIONS = [
    ["boxed_warning", 3], ["contraindications", 3], ["do_not_use", 3], ["drug_interactions", 2], ["ask_doctor_or_pharmacist", 2],
    ["warnings_and_cautions", 1], ["warnings", 1], ["precautions", 1], ["information_for_patients", 1],
  ];

  const ROUTE_AR = { ORAL: "فموي", TOPICAL: "موضعي", OPHTHALMIC: "للعين", OTIC: "للأذن", NASAL: "للأنف", "RESPIRATORY (INHALATION)": "استنشاق",
    INTRAVENOUS: "وريدي", INTRAMUSCULAR: "عضلي", SUBCUTANEOUS: "تحت الجلد", RECTAL: "شرجي", VAGINAL: "مهبلي", TRANSDERMAL: "لصقة جلدية", SUBLINGUAL: "تحت اللسان", DENTAL: "للأسنان", BUCCAL: "داخل الخد", CUTANEOUS: "على الجلد" };
  const FORM_ROUTE = { tablet: "ORAL", capsule: "ORAL", syrup: "ORAL", suspension: "ORAL", drops: "", cream: "TOPICAL", ointment: "TOPICAL", gel: "TOPICAL",
    spray: "", inhaler: "RESPIRATORY (INHALATION)", injection: "INJECTION", suppository: "RECTAL" };

  // Arabic brand names → Latin trade names as registered in the Gulf (for the Saudi registry search)
  const AR_BRAND = { "بنادول": "panadol", "بانادول": "panadol", "بنادول اكسترا": "panadol", "أدول": "adol", "فيفادول": "fevadol", "تايلينول": "tylenol",
    "بروفين": "brufen", "بروفن": "brufen", "نوروفين": "nurofen", "أدفيل": "advil", "فولتارين": "voltaren", "كتافلام": "cataflam", "موبيك": "mobic",
    "أوجمنتين": "augmentin", "اوجمنتين": "augmentin", "أموكسيل": "amoxil", "زيثروماكس": "zithromax", "كلاسيد": "klacid", "سيبروباي": "ciprobay", "فلاجيل": "flagyl",
    "كلاريتين": "claritine", "زيرتك": "zyrtec", "تلفاست": "telfast", "أريوس": "aerius", "نيكسيوم": "nexium", "لوسك": "losec", "كونترولوك": "controloc",
    "إيموديوم": "imodium", "جلوكوفاج": "glucophage", "أماريل": "amaryl", "جانوفيا": "januvia", "جارديانس": "jardiance", "فورسيجا": "forxiga", "أوزمبيك": "ozempic",
    "ليبيتور": "lipitor", "كريستور": "crestor", "كونكور": "concor", "نورفاسك": "norvasc", "كوزار": "cozaar", "ديوفان": "diovan", "لازكس": "lasix",
    "بلافيكس": "plavix", "إليكويس": "eliquis", "زاريلتو": "xarelto", "يوثيروكس": "euthyrox", "فنتولين": "ventolin", "فينتولين": "ventolin", "سنجولير": "singulair",
    "سيبرالكس": "cipralex", "زولوفت": "lustral", "بروزاك": "prozac", "زاناكس": "xanax", "ليريكا": "lyrica", "ترامال": "tramal", "زيلوريك": "zyloric",
    "فياجرا": "viagra", "سياليس": "cialis", "ديباكين": "depakine", "تيجريتول": "tegretol", "كيبرا": "keppra", "أوتريفين": "otrivin" };
  return { AR, AR_BRAND, CLASS_TERMS, SECTIONS, SECTION_ORDER, IX_SECTIONS, ROUTE_AR, FORM_ROUTE };
})();
