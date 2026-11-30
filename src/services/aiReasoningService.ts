import { BarrierCategory, OperatingMode, SupportedLanguage } from '../types';

export type ConversationStage =
  | 'IDLE'
  | 'CONNECTING'
  | 'GREETING_VISIT_CHECK'
  | 'ASKING_BARRIER'
  | 'CONFIRMING_BARRIER'
  | 'REPEAT_UNCLEAR'
  | 'CLOSING_COMPLETE'
  | 'CLOSING_VISITED'
  | 'UNANSWERED'
  | 'INTERRUPTED';

export interface ReasoningResult {
  nextStage: ConversationStage;
  intent?: string;
  confidence: number;
  aiPrompt: string;
  detectedVisitStatus?: 'visited' | 'not_visited' | 'unclear';
  detectedBarrier?: BarrierCategory;
  confirmed?: boolean;
  executionMode: OperatingMode;
  provider: string;
  error?: string;
  errorCode?: string;
}

const VALID_STAGES = new Set<ConversationStage>([
  'IDLE',
  'CONNECTING',
  'GREETING_VISIT_CHECK',
  'ASKING_BARRIER',
  'CONFIRMING_BARRIER',
  'REPEAT_UNCLEAR',
  'CLOSING_COMPLETE',
  'CLOSING_VISITED',
  'UNANSWERED',
  'INTERRUPTED',
]);

const VALID_BARRIERS = new Set<BarrierCategory>([
  'Transportation Difficulty',
  'Financial Constraints',
  'Appointment Unavailability',
  'Lack of Awareness',
  'Health-related Difficulty',
  'Other',
]);

export const LOCALIZED_BARRIERS: Record<SupportedLanguage, Record<BarrierCategory, string>> = {
  English: {
    'Transportation Difficulty': 'transportation difficulty',
    'Financial Constraints': 'financial constraints',
    'Appointment Unavailability': 'appointment unavailability',
    'Lack of Awareness': 'lack of awareness',
    'Health-related Difficulty': 'health-related difficulty',
    Other: 'another difficulty',
  },
  Tamil: {
    'Transportation Difficulty': 'போக்குவரத்து வசதி இல்லாத',
    'Financial Constraints': 'பண நெருக்கடி',
    'Appointment Unavailability': 'மருத்துவமனை நேரம் கிடைக்காத',
    'Lack of Awareness': 'தகவல் தெளிவில்லாத',
    'Health-related Difficulty': 'உடல்நலக் குறைவு',
    Other: 'பிற காரணங்கள்',
  },
  Hindi: {
    'Transportation Difficulty': 'यातायात की कठिनाई',
    'Financial Constraints': 'आर्थिक कठिनाई',
    'Appointment Unavailability': 'अस्पताल में समय न मिलने',
    'Lack of Awareness': 'जानकारी की कमी',
    'Health-related Difficulty': 'स्वास्थ्य संबंधी कठिनाई',
    Other: 'अन्य कारण',
  },
  Telugu: {
    'Transportation Difficulty': 'రవాణా సౌకర్యం లేకపోవడం',
    'Financial Constraints': 'ఆర్థిక ఇబ్బంది',
    'Appointment Unavailability': 'అపాయింట్‌మెంట్ దొరకకపోవడం',
    'Lack of Awareness': 'సమాచారం తెలియకపోవడం',
    'Health-related Difficulty': 'ఆరోగ్య సమస్య',
    Other: 'ఇతర కారణం',
  },
  Malayalam: {
    'Transportation Difficulty': 'യാത്രാസൗകര്യക്കുറവ്',
    'Financial Constraints': 'സാമ്പത്തിക ബുദ്ധിമുട്ട്',
    'Appointment Unavailability': 'അപ്പോയിന്റ്മെന്റ് ലഭിക്കാത്തത്',
    'Lack of Awareness': 'വിവരക്കുറവ്',
    'Health-related Difficulty': 'ആരോഗ്യപ്രശ്നം',
    Other: 'മറ്റ് കാരണങ്ങൾ',
  },
};

export const BARRIER_TAMIL_LABELS = LOCALIZED_BARRIERS.Tamil;

const PROMPTS: Record<SupportedLanguage, Record<string, (vars?: Record<string, string>) => string>> = {
  English: {
    greeting: (v) =>
      `Hello ${v?.patientName}, this is ThodarCare calling from your ${v?.phc}. Have you visited ${v?.hospital} for your ${v?.specialty} consultation?`,
    askBarrier: () => `Could you tell us what prevented you from visiting the hospital?`,
    confirmBarrier: (v) =>
      `I understand. You were unable to visit because of ${v?.barrier}. Is that correct?`,
    repeatUnclear: () =>
      `I could not hear that clearly. Could you please repeat why you could not visit the hospital, or say yes or no?`,
    closingFollowUp: () =>
      `Thank you for confirming. We will inform your healthcare worker so that they can follow up and assist you.`,
    closingVisited: () =>
      `That is great to hear. We will notify your Primary Health Centre and check with the hospital for your consultation summary. Thank you!`,
    noResponseRepeat: () =>
      `Hello, are you still there? Please let us know if you have visited the hospital.`,
  },
  Tamil: {
    greeting: (v) =>
      `வணக்கம் ${v?.patientName}, உங்கள் ${v?.phc} சார்பாக ThodarCare பேசுகிறோம். உங்கள் ${v?.specialty} ஆலோசனைக்காக ${v?.hospital} மருத்துவமனைக்குச் சென்றீர்களா?`,
    askBarrier: () => `மருத்துவமனைக்குச் செல்ல முடியாமல் போன காரணம் என்ன என்பதைச் சொல்ல முடியுமா?`,
    confirmBarrier: (v) =>
      `புரிந்தது. ${v?.barrier} காரணமாக உங்களால் செல்ல முடியவில்லை. இது சரியா?`,
    repeatUnclear: () => `மன்னிக்கவும், தெளிவாகக் கேட்கவில்லை. தயவுசெய்து மீண்டும் சொல்ல முடியுமா?`,
    closingFollowUp: () =>
      `உறுதிப்படுத்தியதற்கு நன்றி. உங்கள் சுகாதாரப் பணியாளருக்கு தகவல் தெரிவிக்கிறோம்; அவர்கள் உங்களுக்கு உதவி செய்வார்கள்.`,
    closingVisited: () =>
      `மகிழ்ச்சி. உங்கள் வருகையை ஆரம்ப சுகாதார நிலையத்திற்குத் தெரிவிக்கிறோம். நன்றி!`,
    noResponseRepeat: () =>
      `ஹலோ, நீங்கள் இணைப்பில் இருக்கிறீர்களா? மருத்துவமனைக்குச் சென்றீர்களா என்பதைத் தெரிவிக்கவும்.`,
  },
  Hindi: {
    greeting: (v) =>
      `नमस्ते ${v?.patientName}, हम आपके ${v?.phc} की ओर से ThodarCare से बात कर रहे हैं। क्या आप अपनी ${v?.specialty} जांच के लिए ${v?.hospital} जा पाए हैं?`,
    askBarrier: () => `कृपया बताएं कि आपको अस्पताल जाने में क्या कठिनाई हुई?`,
    confirmBarrier: (v) =>
      `समझ गया। आप ${v?.barrier} के कारण अस्पताल नहीं जा पाए। क्या यह सही है?`,
    repeatUnclear: () => `माफ़ कीजिए, आवाज़ साफ नहीं आई। कृपया फिर से बताएं या हाँ या ना में जवाब दें।`,
    closingFollowUp: () =>
      `पुष्टि करने के लिए धन्यवाद। हम आपकी आशा स्वास्थ्य कार्यकर्ता को सूचित कर रहे हैं, वे आपकी सहायता करेंगी।`,
    closingVisited: () =>
      `बहुत अच्छा। हम आपके प्राथमिक स्वास्थ्य केंद्र को इसकी जानकारी दे रहे हैं। धन्यवाद!`,
    noResponseRepeat: () => `नमस्ते, क्या आप लाइन पर हैं? कृपया बताएं कि क्या आप अस्पताल गए थे?`,
  },
  Telugu: {
    greeting: (v) =>
      `నమస్కారం ${v?.patientName}, మీ ${v?.phc} తరపున ThodarCare నుండి మాట్లాడుతున్నాము. మీ ${v?.specialty} పరీక్ష కోసం ${v?.hospital} ఆసుపత్రికి వెళ్ళారా?`,
    askBarrier: () => `ఆసుపత్రికి వెళ్ళలేకపోవడానికి గల కారణం ఏమిటో చెప్పగలరా?`,
    confirmBarrier: (v) =>
      `అర్థమైంది. ${v?.barrier} కారణంగా మీరు వెళ్ళలేకపోయారు. ఇది సరైనదేనా?`,
    repeatUnclear: () => `క్షమించండి, స్పష్టంగా వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి లేదా అవును లేదా కాదు అని చెప్పండి.`,
    closingFollowUp: () =>
      `నిర్ధారించినందుకు ధన్యవాదాలు. మీ ఆశా ఆరోగ్య కార్యకర్తకు తెలియజేస్తున్నాము, వారు మీకు సహాయం చేస్తారు.`,
    closingVisited: () =>
      `చాలా సంతోషం. మీ ప్రాథమిక ఆరోగ్య కేంద్రానికి సమాచారం అందిస్తాము. ధన్యవాదాలు!`,
    noResponseRepeat: () => `హలో, మీరు లైన్‌లో ఉన్నారా? మీరు ఆసుపత్రికి వెళ్ళారో లేదో తెలియజేయండి.`,
  },
  Malayalam: {
    greeting: (v) =>
      `നമസ്കാരം ${v?.patientName}, നിങ്ങളുടെ ${v?.phc} ൽ നിന്ന് ThodarCare ആണ് വിളിക്കുന്നത്. നിങ്ങളുടെ ${v?.specialty} പരിശോധനയ്ക്കായി ${v?.hospital} ആശുപത്രിയിൽ പോയോ?`,
    askBarrier: () => `ആശുപത്രിയിൽ പോകാൻ കഴിയാതിരുന്നതിന്റെ കാരണം പറയാമോ?`,
    confirmBarrier: (v) =>
      `മനസ്സിലായി. ${v?.barrier} കാരണമാണ് നിങ്ങൾക്ക് പോകാൻ കഴിയാതിരുന്നത്. ഇത് ശരിയാണോ?`,
    repeatUnclear: () => `ക്ഷമിക്കണം, വ്യക്തമായി കേട്ടില്ല. ദയവായി വീണ്ടും പറയാമോ, അല്ലെങ്കിൽ അതെ അല്ലെങ്കിൽ ഇല്ല എന്ന് പറയുക.`,
    closingFollowUp: () =>
      `സ്ഥിരീകരിച്ചതിന് നന്ദി. ഞങ്ങൾ നിങ്ങളുടെ ആശാ പ്രവർത്തകയെ അറിയിക്കാം, അവർ സഹായിക്കുന്നതാണ്.`,
    closingVisited: () =>
      `വളരെ സന്തോഷം. നിങ്ങളുടെ പ്രാഥമികാരോഗ്യ കേന്ദ്രത്തെ വിവരം അറിയിക്കാം. നന്ദി!`,
    noResponseRepeat: () => `ഹലോ, നിങ്ങൾ ലൈനിലുണ്ടോ? ആശുപത്രിയിൽ പോയോ എന്ന് അറിയിക്കാമോ?`,
  },
};

export function getPromptText(
  language: SupportedLanguage,
  key: keyof typeof PROMPTS['English'],
  vars?: Record<string, string>
): string {
  const table = PROMPTS[language] || PROMPTS.English;
  const fn = table[key] || PROMPTS.English[key];
  return fn(vars);
}

export function getDemoQuickReplies(language: SupportedLanguage): string[] {
  switch (language) {
    case 'Tamil':
      return [
        'இல்லை, நான் இன்னும் போகவில்லை.',
        'போக்குவரத்து வசதி இல்லாததால் என்னால் செல்ல முடியவில்லை.',
        'ஆமாம், அது சரி.',
        'ஆமாம், சென்றுவிட்டேன்.',
      ];
    case 'Hindi':
      return [
        'नहीं, मैं अभी नहीं जा पाया।',
        'बस या गाड़ी नहीं मिलने से नहीं जा सका।',
        'हाँ, यही कारण है।',
        'हाँ, मैं अस्पताल चला गया था।',
      ];
    case 'Telugu':
      return [
        'లేదు, నేను ఇంకా వెళ్ళలేదు.',
        'బస్సు రవాణా సౌకర్యం లేక వెళ్ళలేకపోయాను.',
        'అవును, అదే కారణం.',
        'అవును, ఆసుపత్రికి వెళ్ళాను.',
      ];
    case 'Malayalam':
      return [
        'ഇല്ല, ഞാൻ ഇതുവരെ പോയില്ല.',
        'യാത്രാസൗകര്യം ഇല്ലാത്തതിനാൽ പോകാൻ കഴിഞ്ഞില്ല.',
        'അതെ, അത് ശരിയാണ്.',
        'അതെ, ആശുപത്രിയിൽ പോയി.',
      ];
    default:
      return [
        "No, I haven't gone yet.",
        "I couldn't go because transportation was not available.",
        'Yes.',
        'Yes, I visited the hospital.',
      ];
  }
}

export function getDemoSimulatedAudioSamples(language: SupportedLanguage, stage: ConversationStage): {
  label: string;
  transcript: string;
}[] {
  if (stage === 'CONFIRMING_BARRIER') {
    return [
      {
        label: 'Confirm barrier (Sample Audio)',
        transcript:
          language === 'Tamil'
            ? 'ஆமாம், அதுதான் காரணம்'
            : language === 'Hindi'
            ? 'हाँ, यही कारण है'
            : language === 'Telugu'
            ? 'అవును, అదే కారణం'
            : language === 'Malayalam'
            ? 'അതെ, അത് ശരിയാണ്'
            : 'Yes, that is correct',
      },
      {
        label: 'Correct barrier (Sample Audio)',
        transcript:
          language === 'Tamil'
            ? 'இல்லை, பணம் இல்லை அதனால் போக முடியவில்லை'
            : language === 'Hindi'
            ? 'नहीं, पैसों की दिक्कत थी'
            : 'No, actually it was financial constraints',
      },
    ];
  }

  return [
    {
      label: 'Transport barrier (Sample Audio)',
      transcript:
        language === 'Tamil'
          ? 'இல்லை, பஸ் கிடைக்காததால் போக முடியவில்லை'
          : language === 'Hindi'
          ? 'नहीं, बस नहीं मिलने से मैं नहीं जा पाया'
          : language === 'Telugu'
          ? 'లేదు, బస్సు లేకపోవడం వల్ల వెళ్ళలేకపోయాను'
          : language === 'Malayalam'
          ? 'ഇല്ല, ബസ് ഇല്ലാത്തതിനാൽ പോകാൻ കഴിഞ്ഞില്ല'
          : 'No, there was no bus transport available from our village',
    },
    {
      label: 'Financial constraint (Sample Audio)',
      transcript:
        language === 'Tamil'
          ? 'பண நெருக்கடி காரணமாக செல்ல முடியவில்லை'
          : language === 'Hindi'
          ? 'पैसों की कमी की वजह से नहीं जा सका'
          : 'I could not afford the travel and hospital expenses',
    },
    {
      label: 'Already visited (Sample Audio)',
      transcript:
        language === 'Tamil'
          ? 'ஆமாம், நேற்று மருத்துவமனைக்கு சென்றுவிட்டேன்'
          : language === 'Hindi'
          ? 'हाँ, मैं कल अस्पताल चला गया था'
          : 'Yes, I already visited the hospital yesterday',
    },
  ];
}

export function classifyYesNo(input: string): 'yes' | 'no' | 'unclear' {
  const text = input.toLowerCase().trim();
  const yesKeywords = [
    'yes',
    'yeah',
    'yep',
    'visited',
    'went',
    'done',
    'correct',
    'right',
    'ஆமாம்',
    'ஆம்',
    'சரி',
    'போனேன்',
    'சென்றேன்',
    'சென்றுவிட்டேன்',
    'aama',
    'sari',
    'हाँ',
    'हां',
    'सही',
    'गया',
    'गई',
    'haan',
    'அవును',
    'అవును',
    'వెళ్ళాను',
    'avunu',
    'അതെ',
    'പോയി',
    'ശരിയാണ്',
    'athe',
  ];
  const noKeywords = [
    'no',
    'not',
    "haven't",
    'havent',
    "didn't",
    'didnt',
    "couldn't",
    'couldnt',
    'yet',
    'இல்லை',
    'போகவில்லை',
    'செல்லவில்லை',
    'முடியவில்லை',
    'illai',
    'illa',
    'नहीं',
    'नही',
    'nahi',
    'లేదు',
    'లేకపోయాను',
    'ledhu',
    'ഇല്ല',
    'പോയില്ല',
    'കഴിഞ്ഞില്ല',
  ];

  if (noKeywords.some((k) => text.includes(k))) return 'no';
  if (yesKeywords.some((k) => text.includes(k))) return 'yes';
  return 'unclear';
}

export function classifyBarrier(input: string): BarrierCategory | null {
  const text = input.toLowerCase();

  if (
    /transport|bus|auto|vehicle|travel|fare|distance|road|போக்குவரத்து|பஸ்|வண்டி|வாகனம்|बस|गाड़ी|यातायात|బస్సు|రవాణా|బండి|ബസ്|യാത്ര|വണ്ടി/.test(
      text
    )
  ) {
    return 'Transportation Difficulty';
  }
  if (
    /money|cost|finance|afford|expensive|wage|work|பணம்|செலவு|கூலி|காசு|पैसे|पैसों|खर्च|आर्थिक|డబ్బు|ఖర్చు|ఆర్థిక|പണം|ചെലവ്|സാമ്പത്തിക/.test(
      text
    )
  ) {
    return 'Financial Constraints';
  }
  if (
    /appointment|slot|full|crowded|date|queue|doctor not|நேரம்|டோக்கன்|கூட்டம்|समय|भीड़|नंबर|అపాయింట్|సమయం|రద్దీ|അപ്പോയിന്റ്മെന്റ്|സമയം|തിരക്ക്/.test(
      text
    )
  ) {
    return 'Appointment Unavailability';
  }
  if (
    /didn't know|forgot|where|aware|address|confus|தெரியாது|மறந்து|புரியவில்லை|पता नहीं|भूल|తెలియదు|మర్చిపోయాను|അറിയില്ല|മറന്നു/.test(
      text
    )
  ) {
    return 'Lack of Awareness';
  }
  if (
    /sick|pain|weak|fever|bed|unwell|health|உடல்|வலி|காய்ச்சல்|சோர்வாக|तबीयत|बुखार|दर्द|ज्वరం|నొప్పి|ఆరోగ్యం|പനി|വേദന|ആരോഗ്യം/.test(
      text
    )
  ) {
    return 'Health-related Difficulty';
  }
  if (text.trim().length > 3) {
    return 'Other';
  }
  return null;
}

export function evaluateConversationTurn(params: {
  stage: ConversationStage;
  patientInput: string;
  language: SupportedLanguage;
  patientName: string;
  phc: string;
  hospital: string;
  specialty: string;
  pendingBarrier?: BarrierCategory;
}): ReasoningResult {
  const { stage, patientInput, language, patientName, phc, hospital, specialty, pendingBarrier } = params;

  if (stage === 'GREETING_VISIT_CHECK' || stage === 'REPEAT_UNCLEAR') {
    const yn = classifyYesNo(patientInput);
    const immediateBarrier = classifyBarrier(patientInput);
    if (immediateBarrier && immediateBarrier !== 'Other') {
      return {
        nextStage: 'CONFIRMING_BARRIER',
        intent: 'barrier_reported',
        confidence: 0.91,
        detectedVisitStatus: 'not_visited',
        detectedBarrier: immediateBarrier,
        aiPrompt: getPromptText(language, 'confirmBarrier', {
          barrier: LOCALIZED_BARRIERS[language][immediateBarrier],
        }),
        executionMode: 'demo',
        provider: 'Simulated Rules (Demo)',
      };
    }
    if (yn === 'yes' && stage === 'GREETING_VISIT_CHECK') {
      return {
        nextStage: 'CLOSING_VISITED',
        intent: 'visit_confirmed',
        confidence: 0.95,
        detectedVisitStatus: 'visited',
        aiPrompt: getPromptText(language, 'closingVisited'),
        executionMode: 'demo',
        provider: 'Simulated Rules (Demo)',
      };
    }
    if (yn === 'no') {
      return {
        nextStage: 'ASKING_BARRIER',
        intent: 'not_visited',
        confidence: 0.92,
        detectedVisitStatus: 'not_visited',
        aiPrompt: getPromptText(language, 'askBarrier'),
        executionMode: 'demo',
        provider: 'Simulated Rules (Demo)',
      };
    }
    return {
      nextStage: 'REPEAT_UNCLEAR',
      intent: 'unclear',
      confidence: 0.42,
      detectedVisitStatus: 'unclear',
      aiPrompt: getPromptText(language, 'repeatUnclear'),
      executionMode: 'demo',
      provider: 'Simulated Rules (Demo)',
    };
  }

  if (stage === 'ASKING_BARRIER') {
    const barrier = classifyBarrier(patientInput);
    if (!barrier) {
      return {
        nextStage: 'ASKING_BARRIER',
        intent: 'unclear',
        confidence: 0.4,
        aiPrompt: getPromptText(language, 'repeatUnclear'),
        executionMode: 'demo',
        provider: 'Simulated Rules (Demo)',
      };
    }
    return {
      nextStage: 'CONFIRMING_BARRIER',
      intent: 'barrier_reported',
      confidence: barrier === 'Other' ? 0.74 : 0.9,
      detectedBarrier: barrier,
      aiPrompt: getPromptText(language, 'confirmBarrier', {
        barrier: LOCALIZED_BARRIERS[language][barrier],
      }),
      executionMode: 'demo',
      provider: 'Simulated Rules (Demo)',
    };
  }

  if (stage === 'CONFIRMING_BARRIER') {
    const yn = classifyYesNo(patientInput);
    if (yn === 'yes') {
      return {
        nextStage: 'CLOSING_COMPLETE',
        intent: 'barrier_confirmed',
        confidence: 0.96,
        detectedBarrier: pendingBarrier,
        confirmed: true,
        aiPrompt: getPromptText(language, 'closingFollowUp'),
        executionMode: 'demo',
        provider: 'Simulated Rules (Demo)',
      };
    }
    if (yn === 'no') {
      return {
        nextStage: 'ASKING_BARRIER',
        intent: 'barrier_rejected',
        confidence: 0.9,
        confirmed: false,
        aiPrompt: getPromptText(language, 'askBarrier'),
        executionMode: 'demo',
        provider: 'Simulated Rules (Demo)',
      };
    }
    return {
      nextStage: 'CONFIRMING_BARRIER',
      intent: 'unclear',
      confidence: 0.45,
      detectedBarrier: pendingBarrier,
      aiPrompt: getPromptText(language, 'repeatUnclear'),
      executionMode: 'demo',
      provider: 'Simulated Rules (Demo)',
    };
  }

  return {
    nextStage: 'GREETING_VISIT_CHECK',
    intent: 'greeting',
    confidence: 1,
    aiPrompt: getPromptText(language, 'greeting', { patientName, phc, hospital, specialty }),
    executionMode: 'demo',
    provider: 'Simulated Rules (Demo)',
  };
}

export async function evaluateConversationTurnAI(params: {
  stage: ConversationStage;
  patientInput: string;
  language: SupportedLanguage;
  patientName: string;
  phc: string;
  hospital: string;
  specialty: string;
  pendingBarrier?: BarrierCategory;
  mode?: OperatingMode;
}): Promise<ReasoningResult> {
  const mode = params.mode || 'live';

  if (mode === 'demo') {
    return evaluateConversationTurn(params);
  }

  // Live AI Mode: strictly call server-side Gemini endpoint and never disguise simulated fallback as Live AI
  try {
    const res = await fetch('/api/voice/reason', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const data = (await res.json().catch(() => ({}))) as {
      nextStage?: string;
      intent?: string;
      confidence?: number;
      aiPrompt?: string;
      detectedVisitStatus?: 'visited' | 'not_visited' | 'unclear';
      detectedBarrier?: string;
      confirmed?: boolean;
      provider?: string;
      error?: string;
      code?: string;
    };

    if (!res.ok) {
      return {
        nextStage: params.stage,
        confidence: 0,
        aiPrompt: '',
        executionMode: 'live',
        provider: 'none',
        error: data.error || 'Live AI reasoning service is unavailable.',
        errorCode: data.code || 'UPSTREAM_ERROR',
      };
    }

    const nextStage = VALID_STAGES.has(data.nextStage as ConversationStage)
      ? (data.nextStage as ConversationStage)
      : params.stage;

    const detectedBarrier = VALID_BARRIERS.has(data.detectedBarrier as BarrierCategory)
      ? (data.detectedBarrier as BarrierCategory)
      : undefined;

    const confidence =
      typeof data.confidence === 'number' ? Math.max(0, Math.min(1, data.confidence)) : 0.85;

    return {
      nextStage,
      intent: data.intent,
      confidence,
      aiPrompt: data.aiPrompt || '',
      detectedVisitStatus: data.detectedVisitStatus,
      detectedBarrier,
      confirmed: data.confirmed,
      executionMode: 'live',
      provider: data.provider || 'Gemini AI',
    };
  } catch {
    return {
      nextStage: params.stage,
      confidence: 0,
      aiPrompt: '',
      executionMode: 'live',
      provider: 'none',
      error: 'Network error reaching Live AI reasoning endpoint.',
      errorCode: 'NETWORK_ERROR',
    };
  }
}
