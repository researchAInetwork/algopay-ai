import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Volume2, VolumeX, MessageCircle, Bot, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { NeuCard } from '../../components/common/NeuCard';
import { NeuButton } from '../../components/common/NeuButton';
import { NeuInput } from '../../components/common/NeuInput';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  intent?: string;
  confidence?: number;
  suggestions?: string[];
  actions?: Array<{ type: string; target: string }>;
}

export const AIAssistant: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'pt', name: 'Português', flag: '🇵🇹' },
    { code: 'sw', name: 'Kiswahili', flag: '🇰🇪' },
    { code: 'ha', name: 'Hausa', flag: '🇳🇬' },
    { code: 'yo', name: 'Yorùbá', flag: '🇳🇬' },
    { code: 'ig', name: 'Igbo', flag: '🇳🇬' },
  ];

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Add welcome message
    if (messages.length === 0) {
      addAIMessage(getWelcomeMessage(language), 'greeting');
    }
  }, [language]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getWelcomeMessage = (lang: string) => {
    const welcomeMessages = {
      en: `Hello ${user?.firstName}! I'm your AI assistant. I can help you with account balance, sending money, exchange rates, security, and more. How can I assist you today?`,
      es: `¡Hola ${user?.firstName}! Soy tu asistente de IA. Puedo ayudarte con el saldo de la cuenta, envío de dinero, tasas de cambio, seguridad y más. ¿Cómo puedo ayudarte hoy?`,
      fr: `Bonjour ${user?.firstName}! Je suis votre assistant IA. Je peux vous aider avec le solde du compte, l'envoi d'argent, les taux de change, la sécurité et plus encore. Comment puis-je vous aider aujourd'hui?`,
      pt: `Olá ${user?.firstName}! Sou seu assistente de IA. Posso ajudá-lo com saldo da conta, envio de dinheiro, taxas de câmbio, segurança e muito mais. Como posso ajudá-lo hoje?`,
      sw: `Hujambo ${user?.firstName}! Mimi ni msaidizi wako wa AI. Ninaweza kukusaidia na salio la akaunti, kutuma pesa, viwango vya kubadilishana, usalama na mengine mengi. Ninawezaje kukusaidia leo?`,
      ha: `Sannu ${user?.firstName}! Ni mai taimaka muku na AI. Zan iya taimaka muku da ma'aunin asusun, aika kuɗi, ƙimar musayar kuɗi, tsaro da sauransu. Ta yaya zan iya taimaka muku yau?`,
      yo: `Bawo ${user?.firstName}! Emi ni oluranlọwọ AI rẹ. Mo le ran yin lọwọ pẹlu iwontunwonsi akọọlẹ, fifi owo ranṣẹ, awọn oṣuwọn paṣipaarọ, aabo ati diẹ sii. Bawo ni mo ṣe le ran yin lọwọ loni?`,
      ig: `Ndewo ${user?.firstName}! Abụ m onye inyeaka AI gị. Enwere m ike inyere gị aka na ego akaụntụ, izipu ego, ọnụ ahịa mgbanwe, nchekwa na ndị ọzọ. Kedu ka m ga-esi nyere gị aka taa?`
    };
    return welcomeMessages[lang as keyof typeof welcomeMessages] || welcomeMessages.en;
  };

  const addUserMessage = (text: string) => {
    const message: Message = {
      id: Date.now().toString(),
      text,
      sender: 'user',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, message]);
  };

  const addAIMessage = (text: string, intent?: string, suggestions?: string[], actions?: Array<{ type: string; target: string }>) => {
    const message: Message = {
      id: Date.now().toString(),
      text,
      sender: 'ai',
      timestamp: new Date(),
      intent,
      suggestions,
      actions
    };
    setMessages(prev => [...prev, message]);
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || loading) return;

    const userMessage = inputMessage.trim();
    setInputMessage('');
    addUserMessage(userMessage);
    setLoading(true);

    try {
      // Mock API call - in production, call actual AI service
      const response = await mockProcessMessage(userMessage, language, user?.id || '');
      
      addAIMessage(
        response.response,
        response.intent,
        response.suggestions,
        response.actions
      );
    } catch (error) {
      console.error('Error sending message:', error);
      addAIMessage('I apologize, but I encountered an error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        await processVoiceMessage(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processVoiceMessage = async (audioBlob: Blob) => {
    setLoading(true);
    
    try {
      // Mock voice processing - in production, call actual voice AI service
      const mockTranscription = getMockTranscription(language);
      addUserMessage(`🎤 ${mockTranscription}`);
      
      const response = await mockProcessMessage(mockTranscription, language, user?.id || '');
      addAIMessage(
        response.response,
        response.intent,
        response.suggestions,
        response.actions
      );

      // Mock text-to-speech
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(response.response);
        utterance.lang = getVoiceLanguage(language);
        speechSynthesis.speak(utterance);
      }
    } catch (error) {
      console.error('Error processing voice message:', error);
      addAIMessage('I had trouble processing your voice message. Please try typing instead.');
    } finally {
      setLoading(false);
    }
  };

  const getMockTranscription = (lang: string) => {
    const transcriptions = {
      en: "What is my account balance?",
      es: "¿Cuál es el saldo de mi cuenta?",
      fr: "Quel est le solde de mon compte?",
      pt: "Qual é o saldo da minha conta?",
      sw: "Salio langu ni kiasi gani?",
      ha: "Menene ma'aunin asusuna?",
      yo: "Kini iwontunwonsi akọọlẹ mi?",
      ig: "Kedu ego dị n'akaụntụ m?"
    };
    return transcriptions[lang as keyof typeof transcriptions] || transcriptions.en;
  };

  const getVoiceLanguage = (lang: string) => {
    const voiceLanguages = {
      en: 'en-US',
      es: 'es-ES',
      fr: 'fr-FR',
      pt: 'pt-PT',
      sw: 'sw-KE',
      ha: 'ha-NG',
      yo: 'yo-NG',
      ig: 'ig-NG'
    };
    return voiceLanguages[lang as keyof typeof voiceLanguages] || 'en-US';
  };

  const mockProcessMessage = async (message: string, lang: string, userId: string) => {
    // Mock AI processing with realistic delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

    const normalizedMessage = message.toLowerCase();
    
    // Mock intent detection and response generation
    if (normalizedMessage.includes('balance') || normalizedMessage.includes('saldo') || normalizedMessage.includes('solde')) {
      return {
        response: getBalanceResponse(lang),
        intent: 'account_balance',
        suggestions: getBalanceSuggestions(lang),
        actions: [{ type: 'navigate', target: '/dashboard' }]
      };
    } else if (normalizedMessage.includes('send') || normalizedMessage.includes('enviar') || normalizedMessage.includes('tuma')) {
      return {
        response: getSendMoneyResponse(lang),
        intent: 'send_money',
        suggestions: getSendMoneySuggestions(lang),
        actions: [{ type: 'navigate', target: '/send' }]
      };
    } else if (normalizedMessage.includes('rate') || normalizedMessage.includes('tasa') || normalizedMessage.includes('taux')) {
      return {
        response: getRatesResponse(lang),
        intent: 'exchange_rates',
        suggestions: getRatesSuggestions(lang),
        actions: [{ type: 'navigate', target: '/rates' }]
      };
    } else {
      return {
        response: getHelpResponse(lang),
        intent: 'help',
        suggestions: getGeneralSuggestions(lang),
        actions: []
      };
    }
  };

  const getBalanceResponse = (lang: string) => {
    const responses = {
      en: 'Your current balance is $2,456.78. You can view detailed balance information in your dashboard.',
      es: 'Su saldo actual es $2,456.78. Puede ver información detallada del saldo en su panel.',
      fr: 'Votre solde actuel est $2,456.78. Vous pouvez voir les informations détaillées du solde dans votre tableau de bord.',
      pt: 'Seu saldo atual é $2,456.78. Você pode ver informações detalhadas do saldo em seu painel.',
      sw: 'Salio lako la sasa ni $2,456.78. Unaweza kuona maelezo ya kina ya salio katika dashibodi yako.',
      ha: 'Kudinka na yanzu shine $2,456.78. Kuna iya ganin cikakken bayani game da ma\'auni a cikin dashboard ɗinku.',
      yo: 'Iye owo to wa ni bayi ni $2,456.78. O le wo alaye pipe nipa iwontunwonsi ni dashboard re.',
      ig: 'Ego gi ugbu a bu $2,456.78. I nwere ike ihụ nkọwa zuru ezu nke ego na dashboard gi.'
    };
    return responses[lang as keyof typeof responses] || responses.en;
  };

  const getSendMoneyResponse = (lang: string) => {
    const responses = {
      en: 'To send money: 1) Go to Send Money, 2) Select recipient, 3) Enter amount, 4) Review and confirm. Transfers are instant on Algorand.',
      es: 'Para enviar dinero: 1) Vaya a Enviar dinero, 2) Seleccione destinatario, 3) Ingrese cantidad, 4) Revise y confirme. Las transferencias son instantáneas en Algorand.',
      fr: 'Pour envoyer de l\'argent: 1) Allez à Envoyer de l\'argent, 2) Sélectionnez le destinataire, 3) Entrez le montant, 4) Vérifiez et confirmez. Les transferts sont instantanés sur Algorand.',
      pt: 'Para enviar dinheiro: 1) Vá para Enviar Dinheiro, 2) Selecione destinatário, 3) Digite valor, 4) Revise e confirme. Transferências são instantâneas no Algorand.',
      sw: 'Kutuma pesa: 1) Nenda kwa Tuma Pesa, 2) Chagua mpokeaji, 3) Ingiza kiasi, 4) Kagua na uthibitishe. Uhamisho ni wa papo hapo kwenye Algorand.',
      ha: 'Don aika kuɗi: 1) Je zuwa Aika Kuɗi, 2) Zaɓi mai karɓa, 3) Shigar da adadi, 4) Bincika kuma tabbatar. Canja wuri suna nan take akan Algorand.',
      yo: 'Lati fi owo ranṣẹ: 1) Lọ si Fi Owo Ranṣẹ, 2) Yan olugba, 3) Tẹ iye owo sii, 4) Ṣayẹwo ki o si jẹrisi. Awọn gbigbe jẹ lẹsẹkẹsẹ lori Algorand.',
      ig: 'Iji zipu ego: 1) Gaa na Zipu Ego, 2) Họrọ onye ga-anata, 3) Tinye ego, 4) Lelee ma kwenye. Mbufe dị ngwa ngwa na Algorand.'
    };
    return responses[lang as keyof typeof responses] || responses.en;
  };

  const getRatesResponse = (lang: string) => {
    const responses = {
      en: 'Current exchange rates are updated every 15 minutes. You can view live rates in the Rates section. We offer competitive rates with transparent fees.',
      es: 'Las tasas de cambio actuales se actualizan cada 15 minutos. Puede ver las tasas en vivo en la sección Tasas. Ofrecemos tasas competitivas con tarifas transparentes.',
      fr: 'Les taux de change actuels sont mis à jour toutes les 15 minutes. Vous pouvez voir les taux en direct dans la section Taux. Nous offrons des taux compétitifs avec des frais transparents.',
      pt: 'As taxas de câmbio atuais são atualizadas a cada 15 minutos. Você pode ver as taxas ao vivo na seção Taxas. Oferecemos taxas competitivas com taxas transparentes.',
      sw: 'Viwango vya kubadilishana vya sasa vinasasishwa kila dakika 15. Unaweza kuona viwango vya moja kwa moja katika sehemu ya Viwango. Tunatoa viwango vya ushindani na ada wazi.',
      ha: 'Ana sabunta ƙimar musayar kuɗi na yanzu kowane minti 15. Kuna iya ganin ƙimar kai tsaye a cikin sashin Rates. Muna ba da ƙimar gasa tare da kudade masu bayyana.',
      yo: 'Awọn oṣuwọn paṣipaarọ lọwọlọwọ ni a ṣe imudojuiwọn ni gbogbo iṣẹju 15. O le wo awọn oṣuwọn laaye ni abala Awọn oṣuwọn. A nfunni ni awọn oṣuwọn ifigagbaga pẹlu awọn owo ti o han gbangba.',
      ig: 'A na-emelite ọnụ ahịa mgbanwe ugbu a kwa nkeji 15. Ị nwere ike ịhụ ọnụ ahịa ndụ na ngalaba Ọnụ ahịa. Anyị na-enye ọnụ ahịa asọmpi na ụgwọ doro anya.'
    };
    return responses[lang as keyof typeof responses] || responses.en;
  };

  const getHelpResponse = (lang: string) => {
    const responses = {
      en: 'I can help you with account balance, sending money, exchange rates, security, and fees. What would you like to know?',
      es: 'Puedo ayudarte con el saldo de la cuenta, envío de dinero, tasas de cambio, seguridad y tarifas. ¿Qué te gustaría saber?',
      fr: 'Je peux vous aider avec le solde du compte, l\'envoi d\'argent, les taux de change, la sécurité et les frais. Que souhaitez-vous savoir?',
      pt: 'Posso ajudá-lo com saldo da conta, envio de dinheiro, taxas de câmbio, segurança e taxas. O que você gostaria de saber?',
      sw: 'Ninaweza kukusaidia na salio la akaunti, kutuma pesa, viwango vya kubadilishana, usalama, na ada. Ungependa kujua nini?',
      ha: 'Zan iya taimaka muku da ma\'aunin asusun, aika kuɗi, ƙimar musayar kuɗi, tsaro, da kuɗi. Me kuke so ku sani?',
      yo: 'Mo le ran yin lọwọ pẹlu iwontunwonsi akọọlẹ, fifi owo ranṣẹ, awọn oṣuwọn paṣipaarọ, aabo, ati awọn owo. Kini o fẹ mọ?',
      ig: 'Enwere m ike inyere gị aka na ego akaụntụ, izipu ego, ọnụ ahịa mgbanwe, nchekwa, na ụgwọ. Kedu ihe ị chọrọ ịma?'
    };
    return responses[lang as keyof typeof responses] || responses.en;
  };

  const getBalanceSuggestions = (lang: string) => {
    const suggestions = {
      en: ['Send money', 'Add funds', 'View transactions', 'Exchange rates'],
      es: ['Enviar dinero', 'Agregar fondos', 'Ver transacciones', 'Tasas de cambio'],
      fr: ['Envoyer de l\'argent', 'Ajouter des fonds', 'Voir les transactions', 'Taux de change'],
      pt: ['Enviar dinheiro', 'Adicionar fundos', 'Ver transações', 'Taxas de câmbio'],
      sw: ['Tuma pesa', 'Ongeza fedha', 'Ona miamala', 'Viwango vya kubadilishana'],
      ha: ['Aika kuɗi', 'Ƙara kuɗi', 'Duba ma\'amaloli', 'Ƙimar musayar kuɗi'],
      yo: ['Fi owo ranṣẹ', 'Fi owo kun', 'Wo awọn iṣowo', 'Awọn oṣuwọn paṣipaarọ'],
      ig: ['Zipu ego', 'Tinye ego', 'Lee azụmahịa', 'Ọnụ ahịa mgbanwe']
    };
    return suggestions[lang as keyof typeof suggestions] || suggestions.en;
  };

  const getSendMoneySuggestions = (lang: string) => {
    const suggestions = {
      en: ['Select recipient', 'Enter amount', 'Check rates', 'View history'],
      es: ['Seleccionar destinatario', 'Ingresar cantidad', 'Verificar tasas', 'Ver historial'],
      fr: ['Sélectionner le destinataire', 'Entrer le montant', 'Vérifier les taux', 'Voir l\'historique'],
      pt: ['Selecionar destinatário', 'Inserir valor', 'Verificar taxas', 'Ver histórico'],
      sw: ['Chagua mpokeaji', 'Ingiza kiasi', 'Angalia viwango', 'Ona historia'],
      ha: ['Zaɓi mai karɓa', 'Shigar da adadi', 'Duba ƙima', 'Duba tarihi'],
      yo: ['Yan olugba', 'Tẹ iye owo', 'Ṣayẹwo awọn oṣuwọn', 'Wo itan'],
      ig: ['Họrọ onye ga-anata', 'Tinye ego', 'Lelee ọnụ ahịa', 'Lee akụkọ ihe mere eme']
    };
    return suggestions[lang as keyof typeof suggestions] || suggestions.en;
  };

  const getRatesSuggestions = (lang: string) => {
    const suggestions = {
      en: ['USD to NGN', 'EUR to KES', 'GBP to GHS', 'Rate calculator'],
      es: ['USD a NGN', 'EUR a KES', 'GBP a GHS', 'Calculadora de tasas'],
      fr: ['USD vers NGN', 'EUR vers KES', 'GBP vers GHS', 'Calculateur de taux'],
      pt: ['USD para NGN', 'EUR para KES', 'GBP para GHS', 'Calculadora de taxas'],
      sw: ['USD hadi NGN', 'EUR hadi KES', 'GBP hadi GHS', 'Kikokotoo cha viwango'],
      ha: ['USD zuwa NGN', 'EUR zuwa KES', 'GBP zuwa GHS', 'Na\'urar ƙididdige ƙima'],
      yo: ['USD si NGN', 'EUR si KES', 'GBP si GHS', 'Ẹrọ iṣiro oṣuwọn'],
      ig: ['USD ruo NGN', 'EUR ruo KES', 'GBP ruo GHS', 'Igwe mgbako ọnụ ahịa']
    };
    return suggestions[lang as keyof typeof suggestions] || suggestions.en;
  };

  const getGeneralSuggestions = (lang: string) => {
    const suggestions = {
      en: ['Check balance', 'Send money', 'Exchange rates', 'Help & Support'],
      es: ['Verificar saldo', 'Enviar dinero', 'Tasas de cambio', 'Ayuda y soporte'],
      fr: ['Vérifier le solde', 'Envoyer de l\'argent', 'Taux de change', 'Aide et support'],
      pt: ['Verificar saldo', 'Enviar dinheiro', 'Taxas de câmbio', 'Ajuda e suporte'],
      sw: ['Angalia salio', 'Tuma pesa', 'Viwango vya kubadilishana', 'Msaada na usaidizi'],
      ha: ['Duba ma\'auni', 'Aika kuɗi', 'Ƙimar musayar kuɗi', 'Taimako da goyon baya'],
      yo: ['Ṣayẹwo iwontunwonsi', 'Fi owo ranṣẹ', 'Awọn oṣuwọn paṣipaarọ', 'Iranlọwọ ati atilẹyin'],
      ig: ['Lelee ego', 'Zipu ego', 'Ọnụ ahịa mgbanwe', 'Enyemaka na nkwado']
    };
    return suggestions[lang as keyof typeof suggestions] || suggestions.en;
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputMessage(suggestion);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 h-screen flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              AI Assistant
            </h1>
            <p className="text-sm text-neutral-500">
              Multilingual financial helper
            </p>
          </div>
        </div>

        {/* Language Selector */}
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2 text-sm border-0 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.flag} {lang.name}
            </option>
          ))}
        </select>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4">
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xs lg:max-w-md ${message.sender === 'user' ? 'order-2' : 'order-1'}`}>
              <NeuCard className={`p-3 ${
                message.sender === 'user' 
                  ? 'bg-primary-500 text-white' 
                  : 'bg-neutral-100 dark:bg-neutral-800'
              }`}>
                <div className="flex items-start space-x-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.sender === 'user' 
                      ? 'bg-white/20' 
                      : 'bg-primary-500'
                  }`}>
                    {message.sender === 'user' ? (
                      <User className="w-4 h-4" />
                    ) : (
                      <Bot className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className={`text-sm ${
                      message.sender === 'user' 
                        ? 'text-white' 
                        : 'text-neutral-900 dark:text-neutral-100'
                    }`}>
                      {message.text}
                    </p>
                    <p className={`text-xs mt-1 ${
                      message.sender === 'user' 
                        ? 'text-white/70' 
                        : 'text-neutral-500'
                    }`}>
                      {message.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </NeuCard>

              {/* AI Suggestions */}
              {message.sender === 'ai' && message.suggestions && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {message.suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-xs hover:bg-primary-200 dark:hover:bg-primary-900/50 transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <NeuCard className="p-3 bg-neutral-100 dark:bg-neutral-800">
              <div className="flex items-center space-x-2">
                <Bot className="w-4 h-4 text-primary-500" />
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </div>
            </NeuCard>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <div className="flex-1">
            <NeuInput
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              disabled={loading}
            />
          </div>
          
          <NeuButton
            onClick={isRecording ? stopRecording : startRecording}
            variant={isRecording ? 'primary' : 'secondary'}
            size="sm"
            className="p-3"
          >
            {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </NeuButton>

          <NeuButton
            onClick={sendMessage}
            disabled={!inputMessage.trim() || loading}
            size="sm"
            className="p-3"
          >
            <Send className="w-5 h-5" />
          </NeuButton>
        </div>

        {isRecording && (
          <div className="text-center">
            <div className="inline-flex items-center space-x-2 text-red-500">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium">Recording...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};