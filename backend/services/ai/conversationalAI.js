const logger = require('../logger');
const db = require('../../config/database');

class ConversationalAI {
  constructor() {
    this.supportedLanguages = ['en', 'es', 'fr', 'pt', 'sw', 'ha', 'yo', 'ig'];
    this.conversationContexts = new Map();
    this.knowledgeBase = new Map();
    this.initializeKnowledgeBase();
  }

  /**
   * Initialize knowledge base with common queries and responses
   */
  initializeKnowledgeBase() {
    const knowledgeData = {
      // Account Management
      'account_balance': {
        en: 'Your current balance is {balance} {currency}. You can view detailed balance information in your dashboard.',
        es: 'Su saldo actual es {balance} {currency}. Puede ver información detallada del saldo en su panel.',
        fr: 'Votre solde actuel est {balance} {currency}. Vous pouvez voir les informations détaillées du solde dans votre tableau de bord.',
        pt: 'Seu saldo atual é {balance} {currency}. Você pode ver informações detalhadas do saldo em seu painel.',
        sw: 'Salio lako la sasa ni {balance} {currency}. Unaweza kuona maelezo ya kina ya salio katika dashibodi yako.',
        ha: 'Kudinka na yanzu shine {balance} {currency}. Kuna iya ganin cikakken bayani game da ma\'auni a cikin dashboard ɗinku.',
        yo: 'Iye owo to wa ni bayi ni {balance} {currency}. O le wo alaye pipe nipa iwontunwonsi ni dashboard re.',
        ig: 'Ego gi ugbu a bu {balance} {currency}. I nwere ike ihụ nkọwa zuru ezu nke ego na dashboard gi.'
      },
      
      // Transfer Instructions
      'send_money': {
        en: 'To send money: 1) Go to Send Money, 2) Select recipient, 3) Enter amount, 4) Review and confirm. Transfers are instant on Algorand.',
        es: 'Para enviar dinero: 1) Vaya a Enviar dinero, 2) Seleccione destinatario, 3) Ingrese cantidad, 4) Revise y confirme. Las transferencias son instantáneas en Algorand.',
        fr: 'Pour envoyer de l\'argent: 1) Allez à Envoyer de l\'argent, 2) Sélectionnez le destinataire, 3) Entrez le montant, 4) Vérifiez et confirmez. Les transferts sont instantanés sur Algorand.',
        pt: 'Para enviar dinheiro: 1) Vá para Enviar Dinheiro, 2) Selecione destinatário, 3) Digite valor, 4) Revise e confirme. Transferências são instantâneas no Algorand.',
        sw: 'Kutuma pesa: 1) Nenda kwa Tuma Pesa, 2) Chagua mpokeaji, 3) Ingiza kiasi, 4) Kagua na uthibitishe. Uhamisho ni wa papo hapo kwenye Algorand.',
        ha: 'Don aika kuɗi: 1) Je zuwa Aika Kuɗi, 2) Zaɓi mai karɓa, 3) Shigar da adadi, 4) Bincika kuma tabbatar. Canja wuri suna nan take akan Algorand.',
        yo: 'Lati fi owo ranṣẹ: 1) Lọ si Fi Owo Ranṣẹ, 2) Yan olugba, 3) Tẹ iye owo sii, 4) Ṣayẹwo ki o si jẹrisi. Awọn gbigbe jẹ lẹsẹkẹsẹ lori Algorand.',
        ig: 'Iji zipu ego: 1) Gaa na Zipu Ego, 2) Họrọ onye ga-anata, 3) Tinye ego, 4) Lelee ma kwenye. Mbufe dị ngwa ngwa na Algorand.'
      },

      // Exchange Rates
      'exchange_rates': {
        en: 'Current exchange rates are updated every 15 minutes. You can view live rates in the Rates section. We offer competitive rates with transparent fees.',
        es: 'Las tasas de cambio actuales se actualizan cada 15 minutos. Puede ver las tasas en vivo en la sección Tasas. Ofrecemos tasas competitivas con tarifas transparentes.',
        fr: 'Les taux de change actuels sont mis à jour toutes les 15 minutes. Vous pouvez voir les taux en direct dans la section Taux. Nous offrons des taux compétitifs avec des frais transparents.',
        pt: 'As taxas de câmbio atuais são atualizadas a cada 15 minutos. Você pode ver as taxas ao vivo na seção Taxas. Oferecemos taxas competitivas com taxas transparentes.',
        sw: 'Viwango vya kubadilishana vya sasa vinasasishwa kila dakika 15. Unaweza kuona viwango vya moja kwa moja katika sehemu ya Viwango. Tunatoa viwango vya ushindani na ada wazi.',
        ha: 'Ana sabunta ƙimar musayar kuɗi na yanzu kowane minti 15. Kuna iya ganin ƙimar kai tsaye a cikin sashin Rates. Muna ba da ƙimar gasa tare da kudade masu bayyana.',
        yo: 'Awọn oṣuwọn paṣipaarọ lọwọlọwọ ni a ṣe imudojuiwọn ni gbogbo iṣẹju 15. O le wo awọn oṣuwọn laaye ni abala Awọn oṣuwọn. A nfunni ni awọn oṣuwọn ifigagbaga pẹlu awọn owo ti o han gbangba.',
        ig: 'A na-emelite ọnụ ahịa mgbanwe ugbu a kwa nkeji 15. Ị nwere ike ịhụ ọnụ ahịa ndụ na ngalaba Ọnụ ahịa. Anyị na-enye ọnụ ahịa asọmpi na ụgwọ doro anya.'
      },

      // Security
      'security': {
        en: 'Your account is secured with bank-level encryption. We use Algorand blockchain for transparent and immutable transaction records. Enable 2FA for additional security.',
        es: 'Su cuenta está protegida con cifrado de nivel bancario. Usamos blockchain Algorand para registros de transacciones transparentes e inmutables. Habilite 2FA para seguridad adicional.',
        fr: 'Votre compte est sécurisé avec un chiffrement de niveau bancaire. Nous utilisons la blockchain Algorand pour des enregistrements de transactions transparents et immuables. Activez 2FA pour une sécurité supplémentaire.',
        pt: 'Sua conta é protegida com criptografia de nível bancário. Usamos blockchain Algorand para registros de transações transparentes e imutáveis. Ative 2FA para segurança adicional.',
        sw: 'Akaunti yako imehifadhiwa na usimbaji fiche wa kiwango cha benki. Tunatumia blockchain ya Algorand kwa rekodi za miamala zilizo wazi na zisizoweza kubadilishwa. Wezesha 2FA kwa usalama wa ziada.',
        ha: 'An kiyaye asusun ku da ɓoyewa na matakin banki. Muna amfani da blockchain Algorand don bayanan ma\'amala masu bayyana da marasa canzawa. Kunna 2FA don ƙarin tsaro.',
        yo: 'Akọọlẹ rẹ wa ni aabo pẹlu fifi ẹnọ kọ ipele banki. A nlo blockchain Algorand fun awọn igbasilẹ iṣowo ti o han ati ti ko le yipada. Mu 2FA ṣiṣẹ fun aabo afikun.',
        ig: 'Akaụntụ gị echekwara na nzuzo ọkwa ụlọ akụ. Anyị na-eji blockchain Algorand maka ndekọ azụmahịa doro anya na nke a na-apụghị ịgbanwe. Mee ka 2FA rụọ ọrụ maka nchekwa ọzọ.'
      },

      // Fees
      'fees': {
        en: 'Our fees are transparent: 1% for transfers, $2.99 fixed fee for deposits. No hidden charges. Algorand network fees are minimal (~$0.001).',
        es: 'Nuestras tarifas son transparentes: 1% para transferencias, tarifa fija de $2.99 para depósitos. Sin cargos ocultos. Las tarifas de red de Algorand son mínimas (~$0.001).',
        fr: 'Nos frais sont transparents: 1% pour les transferts, frais fixes de 2,99$ pour les dépôts. Aucun frais caché. Les frais de réseau Algorand sont minimes (~0,001$).',
        pt: 'Nossas taxas são transparentes: 1% para transferências, taxa fixa de $2,99 para depósitos. Sem taxas ocultas. As taxas de rede Algorand são mínimas (~$0,001).',
        sw: 'Ada zetu ni wazi: 1% kwa uhamisho, ada ya kudumu ya $2.99 kwa amana. Hakuna malipo ya siri. Ada za mtandao wa Algorand ni ndogo (~$0.001).',
        ha: 'Kuɗaɗenmu a bayyane suke: 1% don canja wuri, ƙayyadadden kuɗi na $2.99 don ajiya. Babu ɓoyayyun cajin. Kuɗaɗen hanyar sadarwa na Algorand kaɗan ne (~$0.001).',
        yo: 'Awọn owo wa han gbangba: 1% fun awọn gbigbe, owo ti a fi sinu $2.99 fun awọn idogo. Ko si awọn idiyele ti a fi pamọ. Awọn owo nẹtiwọọki Algorand kere ju (~$0.001).',
        ig: 'Ụgwọ anyị doro anya: 1% maka mbufe, ụgwọ kwụsiri ike $2.99 maka nkwụnye ego. Enweghị ụgwọ zoro ezo. Ụgwọ netwọk Algorand dị ntakịrị (~$0.001).'
      }
    };

    for (const [key, translations] of Object.entries(knowledgeData)) {
      this.knowledgeBase.set(key, translations);
    }

    logger.info('Conversational AI knowledge base initialized');
  }

  /**
   * Process user message and generate response
   */
  async processMessage(messageData) {
    try {
      const {
        userId,
        message,
        language = 'en',
        conversationId,
        context = {}
      } = messageData;

      // Get or create conversation context
      const conversationContext = this.getConversationContext(conversationId || userId, context);

      // Detect intent from message
      const intent = await this.detectIntent(message, language);

      // Generate response based on intent
      const response = await this.generateResponse(intent, language, conversationContext, userId);

      // Update conversation context
      this.updateConversationContext(conversationId || userId, {
        lastMessage: message,
        lastIntent: intent,
        lastResponse: response.text,
        timestamp: new Date()
      });

      // Log conversation
      await this.logConversation(userId, message, response.text, intent, language);

      return {
        success: true,
        response: response.text,
        intent: intent.name,
        confidence: intent.confidence,
        suggestions: response.suggestions,
        actions: response.actions,
        language
      };
    } catch (error) {
      logger.error('Error processing message:', error);
      return {
        success: false,
        error: error.message,
        response: this.getErrorResponse(messageData.language || 'en')
      };
    }
  }

  /**
   * Detect user intent from message
   */
  async detectIntent(message, language) {
    const normalizedMessage = message.toLowerCase().trim();
    
    // Intent patterns for different languages
    const intentPatterns = {
      account_balance: {
        en: ['balance', 'money', 'funds', 'account', 'how much'],
        es: ['saldo', 'dinero', 'fondos', 'cuenta', 'cuánto'],
        fr: ['solde', 'argent', 'fonds', 'compte', 'combien'],
        pt: ['saldo', 'dinheiro', 'fundos', 'conta', 'quanto'],
        sw: ['salio', 'pesa', 'fedha', 'akaunti', 'kiasi'],
        ha: ['ma\'auni', 'kuɗi', 'asusun', 'nawa'],
        yo: ['iwontunwonsi', 'owo', 'akọọlẹ', 'elo'],
        ig: ['ego', 'akaụntụ', 'ole']
      },
      
      send_money: {
        en: ['send', 'transfer', 'pay', 'remit', 'money'],
        es: ['enviar', 'transferir', 'pagar', 'remitir', 'dinero'],
        fr: ['envoyer', 'transférer', 'payer', 'remettre', 'argent'],
        pt: ['enviar', 'transferir', 'pagar', 'remeter', 'dinheiro'],
        sw: ['tuma', 'hamisha', 'lipa', 'pesa'],
        ha: ['aika', 'canja', 'biya', 'kuɗi'],
        yo: ['fi ranṣẹ', 'gbe', 'san', 'owo'],
        ig: ['zipu', 'bufee', 'kwụọ', 'ego']
      },

      exchange_rates: {
        en: ['rate', 'exchange', 'convert', 'currency', 'price'],
        es: ['tasa', 'cambio', 'convertir', 'moneda', 'precio'],
        fr: ['taux', 'change', 'convertir', 'devise', 'prix'],
        pt: ['taxa', 'câmbio', 'converter', 'moeda', 'preço'],
        sw: ['kiwango', 'kubadilisha', 'sarafu', 'bei'],
        ha: ['ƙima', 'musaya', 'kuɗi', 'farashi'],
        yo: ['oṣuwọn', 'paṣipaarọ', 'owo', 'idiyele'],
        ig: ['ọnụ ahịa', 'mgbanwe', 'ego', 'ọnụ ahịa']
      },

      security: {
        en: ['secure', 'safety', 'protect', 'hack', 'safe', '2fa', 'password'],
        es: ['seguro', 'seguridad', 'proteger', 'hackear', 'contraseña'],
        fr: ['sécurisé', 'sécurité', 'protéger', 'pirater', 'mot de passe'],
        pt: ['seguro', 'segurança', 'proteger', 'hackear', 'senha'],
        sw: ['salama', 'usalama', 'kulinda', 'nywila'],
        ha: ['aminci', 'tsaro', 'kare', 'kalmar sirri'],
        yo: ['aabo', 'aabo', 'daabobo', 'ọrọ igbaniwọle'],
        ig: ['nchekwa', 'nchebe', 'okwu nzuzo']
      },

      fees: {
        en: ['fee', 'cost', 'charge', 'price', 'expensive', 'cheap'],
        es: ['tarifa', 'costo', 'cargo', 'precio', 'caro', 'barato'],
        fr: ['frais', 'coût', 'charge', 'prix', 'cher', 'pas cher'],
        pt: ['taxa', 'custo', 'cobrança', 'preço', 'caro', 'barato'],
        sw: ['ada', 'gharama', 'bei', 'ghali', 'rahisi'],
        ha: ['kuɗi', 'farashi', 'tsada', 'arha'],
        yo: ['owo', 'idiyele', 'gbowolori', 'poku'],
        ig: ['ụgwọ', 'ọnụ ahịa', 'dị oke ọnụ', 'dị ọnụ ala']
      },

      help: {
        en: ['help', 'support', 'assist', 'problem', 'issue'],
        es: ['ayuda', 'soporte', 'asistir', 'problema'],
        fr: ['aide', 'support', 'assister', 'problème'],
        pt: ['ajuda', 'suporte', 'assistir', 'problema'],
        sw: ['msaada', 'usaidizi', 'tatizo'],
        ha: ['taimako', 'goyon baya', 'matsala'],
        yo: ['iranlọwọ', 'atilẹyin', 'iṣoro'],
        ig: ['enyemaka', 'nkwado', 'nsogbu']
      }
    };

    // Calculate confidence scores for each intent
    const intentScores = {};
    
    for (const [intentName, patterns] of Object.entries(intentPatterns)) {
      const languagePatterns = patterns[language] || patterns.en;
      let score = 0;
      
      for (const pattern of languagePatterns) {
        if (normalizedMessage.includes(pattern)) {
          score += 1;
        }
      }
      
      // Normalize score
      intentScores[intentName] = score / languagePatterns.length;
    }

    // Find best matching intent
    const bestIntent = Object.entries(intentScores)
      .reduce((best, [intent, score]) => 
        score > best.confidence ? { name: intent, confidence: score } : best,
        { name: 'help', confidence: 0 }
      );

    // If confidence is too low, default to help
    if (bestIntent.confidence < 0.3) {
      bestIntent.name = 'help';
      bestIntent.confidence = 0.5;
    }

    return bestIntent;
  }

  /**
   * Generate response based on intent
   */
  async generateResponse(intent, language, context, userId) {
    try {
      const intentName = intent.name;
      let responseText = '';
      let suggestions = [];
      let actions = [];

      switch (intentName) {
        case 'account_balance':
          const balanceData = await this.getUserBalance(userId);
          responseText = this.getLocalizedResponse('account_balance', language, {
            balance: balanceData.balance,
            currency: balanceData.currency
          });
          suggestions = this.getBalanceSuggestions(language);
          actions = [{ type: 'navigate', target: '/dashboard' }];
          break;

        case 'send_money':
          responseText = this.getLocalizedResponse('send_money', language);
          suggestions = this.getSendMoneySuggestions(language);
          actions = [{ type: 'navigate', target: '/send' }];
          break;

        case 'exchange_rates':
          responseText = this.getLocalizedResponse('exchange_rates', language);
          suggestions = this.getRatesSuggestions(language);
          actions = [{ type: 'navigate', target: '/rates' }];
          break;

        case 'security':
          responseText = this.getLocalizedResponse('security', language);
          suggestions = this.getSecuritySuggestions(language);
          actions = [{ type: 'navigate', target: '/profile' }];
          break;

        case 'fees':
          responseText = this.getLocalizedResponse('fees', language);
          suggestions = this.getFeesSuggestions(language);
          break;

        default:
          responseText = this.getHelpResponse(language);
          suggestions = this.getGeneralSuggestions(language);
      }

      return {
        text: responseText,
        suggestions,
        actions
      };
    } catch (error) {
      logger.error('Error generating response:', error);
      return {
        text: this.getErrorResponse(language),
        suggestions: [],
        actions: []
      };
    }
  }

  /**
   * Get localized response from knowledge base
   */
  getLocalizedResponse(key, language, variables = {}) {
    const responses = this.knowledgeBase.get(key);
    if (!responses) {
      return this.getErrorResponse(language);
    }

    let response = responses[language] || responses.en;
    
    // Replace variables in response
    for (const [variable, value] of Object.entries(variables)) {
      response = response.replace(`{${variable}}`, value);
    }

    return response;
  }

  /**
   * Get user balance (mock implementation)
   */
  async getUserBalance(userId) {
    try {
      const result = await db.query(
        'SELECT balance FROM wallets WHERE user_id = $1',
        [userId]
      );

      if (result.rows.length > 0) {
        return {
          balance: parseFloat(result.rows[0].balance).toFixed(2),
          currency: 'USD'
        };
      }

      return { balance: '0.00', currency: 'USD' };
    } catch (error) {
      logger.error('Error getting user balance:', error);
      return { balance: '0.00', currency: 'USD' };
    }
  }

  /**
   * Get conversation context
   */
  getConversationContext(conversationId, initialContext = {}) {
    if (!this.conversationContexts.has(conversationId)) {
      this.conversationContexts.set(conversationId, {
        ...initialContext,
        startTime: new Date(),
        messageCount: 0
      });
    }

    return this.conversationContexts.get(conversationId);
  }

  /**
   * Update conversation context
   */
  updateConversationContext(conversationId, updates) {
    const context = this.getConversationContext(conversationId);
    Object.assign(context, updates);
    context.messageCount = (context.messageCount || 0) + 1;
    context.lastUpdate = new Date();
  }

  /**
   * Log conversation for analytics
   */
  async logConversation(userId, message, response, intent, language) {
    try {
      await db.query(`
        INSERT INTO conversation_logs 
        (user_id, message, response, intent, language, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
      `, [userId, message, response, intent, language]);
    } catch (error) {
      logger.error('Error logging conversation:', error);
    }
  }

  /**
   * Voice processing (mock implementation)
   */
  async processVoiceMessage(voiceData) {
    try {
      const {
        userId,
        audioBuffer,
        language = 'en',
        conversationId
      } = voiceData;

      // Mock speech-to-text conversion
      const transcribedText = await this.speechToText(audioBuffer, language);
      
      // Process as regular text message
      const textResponse = await this.processMessage({
        userId,
        message: transcribedText,
        language,
        conversationId
      });

      // Convert response to speech
      const audioResponse = await this.textToSpeech(textResponse.response, language);

      return {
        success: true,
        transcription: transcribedText,
        textResponse: textResponse.response,
        audioResponse,
        intent: textResponse.intent,
        confidence: textResponse.confidence
      };
    } catch (error) {
      logger.error('Error processing voice message:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Mock speech-to-text
   */
  async speechToText(audioBuffer, language) {
    // Mock implementation - in production, integrate with speech recognition API
    const mockTranscriptions = {
      en: "What is my account balance?",
      es: "¿Cuál es el saldo de mi cuenta?",
      fr: "Quel est le solde de mon compte?",
      pt: "Qual é o saldo da minha conta?",
      sw: "Salio langu ni kiasi gani?",
      ha: "Menene ma'aunin asusuna?",
      yo: "Kini iwontunwonsi akọọlẹ mi?",
      ig: "Kedu ego dị n'akaụntụ m?"
    };

    return mockTranscriptions[language] || mockTranscriptions.en;
  }

  /**
   * Mock text-to-speech
   */
  async textToSpeech(text, language) {
    // Mock implementation - in production, integrate with TTS API
    return {
      audioUrl: `https://api.algopay.com/tts?text=${encodeURIComponent(text)}&lang=${language}`,
      duration: Math.ceil(text.length / 10), // Mock duration calculation
      format: 'mp3'
    };
  }

  /**
   * Get suggestion responses for different intents
   */
  getBalanceSuggestions(language) {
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

    return suggestions[language] || suggestions.en;
  }

  getSendMoneySuggestions(language) {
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

    return suggestions[language] || suggestions.en;
  }

  getRatesSuggestions(language) {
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

    return suggestions[language] || suggestions.en;
  }

  getSecuritySuggestions(language) {
    const suggestions = {
      en: ['Enable 2FA', 'Change password', 'View security log', 'Backup wallet'],
      es: ['Habilitar 2FA', 'Cambiar contraseña', 'Ver registro de seguridad', 'Respaldar billetera'],
      fr: ['Activer 2FA', 'Changer le mot de passe', 'Voir le journal de sécurité', 'Sauvegarder le portefeuille'],
      pt: ['Ativar 2FA', 'Alterar senha', 'Ver log de segurança', 'Backup da carteira'],
      sw: ['Wezesha 2FA', 'Badilisha nywila', 'Ona kumbukumbu ya usalama', 'Hifadhi pochi'],
      ha: ['Kunna 2FA', 'Canja kalmar sirri', 'Duba tarihin tsaro', 'Ajiye walat'],
      yo: ['Mu 2FA ṣiṣẹ', 'Yi ọrọ igbaniwọle pada', 'Wo akọọlẹ aabo', 'Ṣe afẹyinti apamọ'],
      ig: ['Mee ka 2FA rụọ ọrụ', 'Gbanwee okwu nzuzo', 'Lee ndekọ nchekwa', 'Chekwaa obere akpa']
    };

    return suggestions[language] || suggestions.en;
  }

  getFeesSuggestions(language) {
    const suggestions = {
      en: ['Fee calculator', 'Compare providers', 'Fee schedule', 'Save on fees'],
      es: ['Calculadora de tarifas', 'Comparar proveedores', 'Horario de tarifas', 'Ahorrar en tarifas'],
      fr: ['Calculateur de frais', 'Comparer les fournisseurs', 'Grille tarifaire', 'Économiser sur les frais'],
      pt: ['Calculadora de taxas', 'Comparar provedores', 'Tabela de taxas', 'Economizar em taxas'],
      sw: ['Kikokotoo cha ada', 'Linganisha watoa huduma', 'Ratiba ya ada', 'Okoa ada'],
      ha: ['Na\'urar ƙididdige kuɗi', 'Kwatanta masu ba da sabis', 'Jadawalin kuɗi', 'Ajiye kuɗi'],
      yo: ['Ẹrọ iṣiro owo', 'Fi awọn olupese we', 'Eto owo', 'Fi owo pamọ'],
      ig: ['Igwe mgbako ụgwọ', 'Tụnyere ndị na-enye ọrụ', 'Usoro ụgwọ', 'Chekwaa ụgwọ']
    };

    return suggestions[language] || suggestions.en;
  }

  getGeneralSuggestions(language) {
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

    return suggestions[language] || suggestions.en;
  }

  getHelpResponse(language) {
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

    return responses[language] || responses.en;
  }

  getErrorResponse(language) {
    const responses = {
      en: 'I apologize, but I encountered an error. Please try again or contact support.',
      es: 'Me disculpo, pero encontré un error. Inténtalo de nuevo o contacta al soporte.',
      fr: 'Je m\'excuse, mais j\'ai rencontré une erreur. Veuillez réessayer ou contacter le support.',
      pt: 'Peço desculpas, mas encontrei um erro. Tente novamente ou entre em contato com o suporte.',
      sw: 'Naomba radhi, lakini nimekutana na hitilafu. Tafadhali jaribu tena au wasiliana na msaada.',
      ha: 'Ina neman gafara, amma na gamu da kuskure. Da fatan za ku sake gwadawa ko tuntuɓar tallafi.',
      yo: 'Mo tọrọ gafara, ṣugbọn mo pade aṣiṣe kan. Jọwọ gbiyanju lẹẹkansi tabi kan si atilẹyin.',
      ig: 'Ana m arịọ mgbaghara, mana ahụrụ m njehie. Biko nwaa ọzọ ma ọ bụ kpọtụrụ nkwado.'
    };

    return responses[language] || responses.en;
  }
}

module.exports = new ConversationalAI();