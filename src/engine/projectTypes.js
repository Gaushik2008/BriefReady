import { activeText } from './intent.js';
// Project-type intelligence: detect what kind of project this is, then check a type-specific list of topics.
// Everything is deterministic and grounded: a topic counts as covered only if the client's own words match,
// and the matched words are shown as the quote. A topic the client did not mention is Missing, never assumed.
// The seven core decisions (and the risk score) are separate; topics are an additional, transparent checklist.

import { classifyMention } from './facts.js';

export const MAX_TOPIC_QUESTIONS = 7;

const NUM = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten)';
const PAGE_NAME = '(?:home|about(?: us| me)?|services?|projects?|work|portfolio|gallery|blog|pricing|faq|contact(?: us)?)';
const PAGE_LIST = new RegExp(`\\b${PAGE_NAME}(?:\\s*(?:,|and|&)\\s*${PAGE_NAME})+`, 'i');

// Topics that apply to most web projects. Asked last, so they are the first to be cut by the cap.
const COMMON_TOPICS = [
  {
    id: 'acceptance',
    label: 'Acceptance criteria',
    priority: 'P2',
    mention: /\b(acceptance|sign[- ]?off|approval|approve|definition of done|testing|tested)\b/i,
    question: 'How will you decide the work is finished and accepted: a checklist, a demo, a review round?',
    why: 'Without agreed acceptance criteria, "done" becomes a matter of opinion and invites extra revisions.',
  },
  {
    id: 'hosting',
    label: 'Hosting and domain',
    priority: 'P3',
    mention: /\b(hosting|domain|vercel|netlify|godaddy|hostinger|server)\b/i,
    question: 'Do you already have a domain and hosting, or should I set them up?',
    why: 'Changes the launch tasks and the ongoing cost.',
  },
  {
    id: 'maintenance',
    label: 'Maintenance and support',
    priority: 'P3',
    mention: /\b(maintenance|maintain|support|after launch|handover|training|updates after)\b/i,
    question: 'Who will maintain the site after launch, and do you want a support period included?',
    why: 'Support after launch is real work; agreeing it now prevents unpaid follow-up.',
  },
];

export const PROJECT_TYPES = [
  {
    id: 'ecommerce',
    label: 'E-commerce store',
    detect: /\b(online (?:store|shop|storefront|retail site)|e-?commerce(?:\s+(?:website|site|platform|app|store))?|web ?(?:shop|store)|shopping (?:cart|site)|(?:store|shop) for|shop where|storefront)\b/i,
    topics: [
      {
        id: 'products',
        label: 'Product management',
        priority: 'P1',
        mention: /\b(?:add|upload|manage|edit|update)\w*\s+(?:\w+\s+){0,3}products?\b|\b(?:admin|dashboard|catalog(?:ue)? management|cms)\b/i,
        question: 'Who will add and update products, and about how many products will the store launch with?',
        why: 'Decides whether an admin area is needed and how much data entry is in scope.',
        accept: 'The owner can add, edit and remove a product (name, price, images, description) without a developer.',
      },
      {
        id: 'cart',
        label: 'Shopping cart',
        priority: 'P2',
        mention: /\b(cart|basket)\b/i,
        ask: false,
        accept: 'A customer can add, remove and change quantities in the cart, and the total updates.',
      },
      {
        id: 'payment',
        label: 'Payments',
        priority: 'P1',
        mention: /\b(pay online|buy online|payments?|pay|checkout)\b/i,
        specific: /\b(razorpay|stripe|paypal|paytm|phonepe|upi|cash on delivery|cod|payment gateway)\b/i,
        question: 'Which payment methods and gateway should customers use (for example UPI, cards, cash on delivery; Razorpay, Stripe)?',
        why: 'Each gateway has different fees, setup effort and approval time.',
        accept: 'A customer can pay with the agreed methods and the order is marked paid only after the gateway confirms it.',
      },
      {
        id: 'shipping',
        label: 'Shipping and delivery',
        priority: 'P1',
        mention: /\b(shipping|courier|shiprocket|delivery charges?|free delivery|home delivery|ships? (?:to|across))\b/i,
        question: 'Where will you ship, how will shipping be charged, and which courier or service will you use?',
        why: 'Shipping rules change checkout logic and may need a courier integration.',
        accept: 'Shipping cost is calculated at checkout according to the agreed rules.',
      },
      {
        id: 'inventory',
        label: 'Inventory and variants',
        priority: 'P2',
        mention: /\b(inventory|stock|sizes?|variants?|colou?rs? options?)\b/i,
        specific: /\b(track(?:ing)?|sync|low[- ]stock|out of stock|quantity|quantities)\b/i,
        question: 'Do you need stock tracking, and do products have sizes or colours that need separate stock counts?',
        why: 'Variants and live stock counts multiply the work on products, cart and orders.',
        accept: 'A product that is out of stock cannot be ordered.',
      },
      {
        id: 'orders',
        label: 'Order management',
        priority: 'P2',
        mention: /\b(orders?|order (?:tracking|status|management)|invoices?|order confirmation)\b/i,
        question: 'How will you receive and manage orders: email alerts, an order dashboard, invoices?',
        why: 'Decides whether an order back-office has to be built.',
        accept: 'Every paid order appears where the owner can see it and triggers the agreed notification.',
      },
      {
        id: 'refunds',
        label: 'Refunds and returns',
        priority: 'P2',
        mention: /\b(refunds?|returns?|exchanges?|cancell?ations?)\b/i,
        question: 'What is your refund and return policy, and should customers start a return on the site?',
        why: 'Self-service returns are a feature of their own; a written policy page is much smaller.',
      },
      {
        id: 'accounts',
        label: 'Customer accounts',
        priority: 'P2',
        mention: /\b(log ?in|sign ?up|accounts?|guest checkout|register)\b/i,
        question: 'Do customers need an account, or can they check out as guests?',
        why: 'Accounts add login, password reset and saved-order features.',
      },
    ],
  },
  {
    id: 'mobile',
    label: 'Mobile app',
    detect: /\bmobile[- ](?:app|application)\b|\b(phone app|android (?:app|application|guide)|ios (?:app|application)|iphone app|app for (?:android|ios)|play store|app store)\b/i,
    topics: [
      {
        id: 'platforms',
        label: 'Platforms',
        priority: 'P1',
        mention: /\b(android|ios|iphone|ipad|both platforms|cross[- ]platform)\b/i,
        question: 'Which platforms must the app run on: Android, iOS or both?',
        why: 'Supporting both platforms can double the effort unless a cross-platform approach is agreed.',
      },
      {
        id: 'screens',
        label: 'Screens and flows',
        priority: 'P1',
        mention: new RegExp(`\\b${NUM}\\s+screens?\\b|\\b(?:screens?|flows?)\\b`, 'i'),
        specific: new RegExp(`\\b${NUM}\\s+screens?\\b`, 'i'),
        question: 'Which screens and user flows does the first version need?',
        why: 'Screen count is the main driver of effort for an app.',
      },
      {
        id: 'backend',
        label: 'Backend and accounts',
        priority: 'P1',
        mention: /\b(backend|server|database|api|login|accounts?|sync)\b/i,
        question: 'Does the app need a server, user accounts or data sync, or does everything stay on the phone?',
        why: 'A backend adds hosting, security and ongoing cost.',
      },
      {
        id: 'store',
        label: 'Store publishing',
        priority: 'P3',
        mention: /\b(play store|app store|publish(?:ing)?|developer account)\b/i,
        question: 'Who will own the store accounts and handle publishing to the Play Store or App Store?',
        why: 'Store accounts and review take time and money outside the build.',
      },
    ],
  },
  {
    id: 'ai',
    label: 'AI feature or application',
    detect: /\b(ai|chat ?bot|llm|gpt|ml|machine[- ]learning|computer[- ]vision|document[- ]grounded (?:assistant|chatbot)|assistant grounded in|recommendation (?:engine|system)|rag(?:[- ]powered)?|retrieval[- ]augmented|(?:large[- ])?language[- ]model|speech[- ]recognition|image classifier|conversational assistant|(?:train|trained) (?:a )?(?:machine[- ]learning )?(?:model|classifier)|classifier to (?:sort|classify|detect|predict)|model (?:that|to) (?:predict\w*|detect\w*|classify\w*|forecast\w*|recommend\w*)|autonomous (?:research )?agent|autonomous agent)\b/i,
    topics: [
      {
        id: 'ai-goal',
        label: 'What the AI should do',
        priority: 'P1',
        mention: /\b(summari[sz]e|classify|generate|answer|recommend|chat ?bot|detect|predict|translate|search)\b/i,
        question: 'What exactly should the AI do for the user (answer questions, summarise, recommend, generate content)?',
        why: '"Add AI" can mean anything from a chatbot to a custom model; the scope and cost differ enormously.',
      },
      {
        id: 'ai-data',
        label: 'Data and knowledge sources',
        priority: 'P1',
        mention: /\b(data|documents?|pdfs?|knowledge base|database|faq|our content)\b/i,
        question: 'What data or documents should the AI use, and where do they live today?',
        why: 'Answer quality depends on the data, and access to it may need extra work.',
      },
      {
        id: 'ai-quality',
        label: 'Accuracy expectations',
        priority: 'P2',
        mention: /\b(accura(?:cy|te)|correct|hallucinat\w+|human review|fallback)\b/i,
        question: 'How accurate must the answers be, and what should happen when the AI is unsure or wrong?',
        why: 'Sets the testing effort and whether human review is required.',
      },
      {
        id: 'ai-cost',
        label: 'Model, privacy and running cost',
        priority: 'P2',
        mention: /\b(openai|gemini|claude|llama|privacy|confidential|on[- ]prem(?:ise)?|api cost|per request)\b/i,
        question: 'Are there privacy limits on what may be sent to an AI provider, and who pays the per-use running cost?',
        why: 'Provider choice and ongoing usage cost affect both design and budget.',
      },
    ],
  },
  {
    id: 'saas',
    label: 'Web app, SaaS or dashboard',
    detect: /\b(saas(?:\s+(?:platform|product|app|application|portal))?|dashboard|admin(?:istration)? (?:panel|console)|web app(?:lication)?|web system|browser app|crm|erp|portal|enterprise (?:software|platform|system|workspace)|enterprise (?:[\w-]+\s+){1,2}(?:system|platform|workspace|software)|enterprise case[- ]management software|subscription (?:platform|product|workspace|application|service)|(?:data )?analytics (?:platform|dashboard|workspace|application|console)|reporting (?:platform|workspace|application|console)|shared workspace|multi-user workspace|browser workspace|workspace for|online (?:system|platform|product|booking system)|full[- ]stack (?:system|platform|[\w-]+\s+system)|compliance (?:platform|workspace|software)|procurement (?:workspace|system)|vendor[- ]management (?:platform|software)|case(?:[- ]management)? platform|subscription service|(?:case management|case[- ]management|data) (?:platform|service|system)|case tracker|platform (?:to|for|that|which|used to)(?!\s+(?:a\s+)?(?:video\s+)?games?\b)|shared (?:administration )?platform|company-wide (?:[\w-]+\s+){0,2}(?:platform|workspace|system)|multi-department (?:[\w-]+\s+){0,2}(?:platform|workspace|system)|internal (?:case )?system|multi-tenant case management service|system (?:for|to) [^.;!?]{0,100}\bonline|browser-based (?:system|application|tool|case tracker)|browser application|browser tool|company software|internal platform|procurement (?:workspace|system))\b/i,
    topics: [
      {
        id: 'roles',
        label: 'Users and roles',
        priority: 'P1',
        mention: /\b(admin|roles?|permissions?|users?|team members?|customers?)\b/i,
        specific: /\b(roles?|permissions?|admin and|admin or)\b/i,
        question: 'Who will use it, and do different kinds of users need different permissions?',
        why: 'Roles and permissions touch almost every screen.',
      },
      {
        id: 'auth',
        label: 'Login and accounts',
        priority: 'P1',
        mention: /\b(log ?in|sign ?up|authentication|sso|google login|accounts?|password)\b/i,
        question: 'How should people sign in (email and password, Google, single sign-on)?',
        why: 'Authentication choices affect security work and third-party setup.',
      },
      {
        id: 'data',
        label: 'Data and reports',
        priority: 'P1',
        mention: /\b(data|reports?|charts?|analytics|export|csv|import)\b/i,
        question: 'What data will it show or store, and do you need charts, reports or exports?',
        why: 'Data volume and reporting needs decide the database and the effort.',
      },
      {
        id: 'saas-billing',
        label: 'Billing',
        priority: 'P2',
        mention: /\b(billing|subscriptions?|pricing plans?|invoices?|stripe|razorpay)\b/i,
        question: 'Will it charge users (subscriptions, one-off payments), and through which provider?',
        why: 'Billing is a large feature with legal and tax implications.',
      },
    ],
  },
  {
    id: 'backend',
    label: 'Backend service',
    detect: /\bbackend\s+(?:api|service|system)\b|\bapi service\b/i,
    common: ['acceptance', 'hosting', 'maintenance'],
    topics: [],
  },
  {
    id: 'automation',
    label: 'Automation workflow',
    detect: /\b(?:automation(?: workflow| system| tool)?|automat(?:e|ed|ing)\w*|automatic reminders?|automated workflow|workflow (?:that|to) (?:routes?|moves?|transfers?|files?|notifies?|notify|sends?|alerts?)|routes? [^.;!?]{1,80} into)\b/i,
    common: ['acceptance', 'hosting', 'maintenance'],
    topics: [
      {
        id: 'automation-flow',
        label: 'Trigger and action',
        priority: 'P1',
        mention: /\b(when|after|once|nightly|daily|weekly|approved|submitted|received|route|transfer|notify|file|sync)\b/i,
        question: 'What event should start the workflow, and what exact action should happen next?',
        why: 'The trigger and resulting action define the automation and its edge cases.',
      },
    ],
  },
  {
    id: 'integration',
    label: 'API or third-party integration',
    detect: /\b(api integration|integrations?|integrate (?:with|our|the)|webhooks?|third[- ]party (?:api|service)|connect (?:it )?(?:to|with)|connect (?:our|the|a|an) [\w-]+(?:\s+[\w-]+){0,5} (?:to|with)|connect (?:customer|order|inventory|return|booking|payment|product|account) [\w-]+(?:\s+[\w-]+){0,4} from [\w-]+(?:\s+[\w-]+){0,2} (?:to|with)|connect (?:new )?[\w-]+(?:\s+[\w-]+){0,3} to (?:[\w-]+\s+){0,2}(?:service|system|tool|platform)|link (?:our|the|a|an)? ?[\w-]+(?:\s+[\w-]+){0,5} (?:to|with)|use (?:zapier|make|ifttt))\b/i,
    topics: [
      {
        id: 'int-systems',
        label: 'Systems to connect',
        priority: 'P1',
        mention: /\b(salesforce|hubspot|zoho|stripe|razorpay|shopify|woocommerce|sheets?|slack|whatsapp|tally|sap|zapier|api)\b/i,
        specific: /\b(salesforce|hubspot|zoho|stripe|razorpay|shopify|woocommerce|google sheets|slack|whatsapp|tally|sap|zapier)\b/i,
        question: 'Which exact systems or services must be connected, and do you have API access or documentation for them?',
        why: 'Each integration has its own limits, costs and approval steps.',
      },
      {
        id: 'int-flow',
        label: 'Data flow',
        priority: 'P1',
        mention: /\b(sync|import|export|push|pull|two[- ]way|one[- ]way|real[- ]time|nightly|daily)\b/i,
        question: 'Which data moves in which direction, and how quickly must it arrive?',
        why: 'Two-way and real-time sync are far harder than one-way batch transfers.',
      },
      {
        id: 'int-failure',
        label: 'Error handling',
        priority: 'P2',
        mention: /\b(retry|errors?|fails?|failure|alerts?|logs?)\b/i,
        question: 'What should happen when the other system is down or rejects data?',
        why: 'Failure handling is often most of the real work in an integration.',
      },
    ],
  },
  {
    id: 'portfolio',
    label: 'Portfolio website',
    detect: /\bportfolio\b/i,
    topics: [
      {
        id: 'pages',
        label: 'Pages',
        priority: 'P1',
        ask: false, // the core "Scope" question already asks for pages
        mention: /\b(pages?|sections?)\b/i,
        specific: PAGE_LIST,
        accept: 'Every listed page exists and is reachable from the navigation on desktop and mobile.',
      },
      {
        id: 'theme',
        label: 'Look and theme',
        priority: 'P3',
        ask: false, // the core "Style" question already asks
        mention: /\b(theme|colou?rs?|brand|logo|fonts?|minimal(?:ist)?)\b/i,
        specific: /\b(?:dark|light)\s+(?:theme|mode|design|background)\b/i,
        accept: 'Every page uses the agreed theme consistently on desktop and mobile.',
      },
      {
        id: 'contact',
        label: 'Contact options',
        priority: 'P2',
        mention: /\b(contact form|whatsapp(?: button| chat)?|call button|click[- ]to[- ]call|email link|phone number)\b/i,
        question: 'How should visitors contact you: a form, a WhatsApp button, email, phone? Where should form messages go?',
        why: 'A form needs a place to deliver messages and spam protection; a WhatsApp link does not.',
        accept: 'Submitting the contact form delivers the message to the owner and shows a confirmation; the WhatsApp button opens a chat with the agreed number.',
      },
      {
        id: 'projects-content',
        label: 'Project case studies',
        priority: 'P2',
        mention: /\b(case stud(?:y|ies)|project (?:details|descriptions?|images|screenshots)|testimonials?)\b/i,
        question: 'How many projects will be shown, and will you supply the descriptions and images for each?',
        why: 'The number of projects and who writes the content is the main hidden cost of a portfolio.',
      },
    ],
  },
  {
    id: 'landing',
    label: 'Landing page',
    detect: /\blanding page\b/i,
    topics: [
      {
        id: 'cta',
        label: 'Goal and call to action',
        priority: 'P1',
        mention: /\b(sign ?up|book(?:ing)?|buy|download|subscribe|call to action|cta|lead|enquir(?:y|ies)|contact form)\b/i,
        question: 'What single action should a visitor take on the page (sign up, book a call, buy)?',
        why: 'A landing page is built around one goal; without it the layout cannot be decided.',
      },
      {
        id: 'sections',
        label: 'Sections',
        priority: 'P1',
        ask: false, // the core "Scope" question already asks
        mention: /\b(sections?|hero|testimonials?|pricing|faq|features)\b/i,
        specific: new RegExp(`\\b${NUM}\\s+sections?\\b`, 'i'),
        accept: 'The page contains the agreed sections in the agreed order.',
      },
      {
        id: 'tracking',
        label: 'Analytics and forms',
        priority: 'P3',
        mention: /\b(analytics|pixel|tracking|google tag|crm|mailchimp|newsletter)\b/i,
        question: 'Do you need analytics, ad pixels or a connection to a CRM or email tool?',
        why: 'Each tracking or CRM connection is a separate set-up and test.',
      },
    ],
  },
  {
    id: 'website',
    label: 'Business website',
    detect: /\b(web ?site|websit(?:e|te)|web page|business site|company site|site)\b/i,
    topics: [
      {
        id: 'pages',
        label: 'Pages',
        priority: 'P1',
        ask: false,
        mention: /\b(pages?|sections?)\b/i,
        specific: PAGE_LIST,
        accept: 'Every listed page exists and is reachable from the navigation on desktop and mobile.',
      },
      {
        id: 'contact',
        label: 'Contact options',
        priority: 'P2',
        mention: /\b(contact form|whatsapp(?: button| chat)?|call button|click[- ]to[- ]call|email link|phone number)\b/i,
        question: 'How should visitors contact you: a form, a WhatsApp button, email, phone?',
        why: 'A form needs a place to deliver messages and spam protection; a WhatsApp link does not.',
        accept: 'Submitting the contact form delivers the message to the owner and shows a confirmation.',
      },
      {
        id: 'features',
        label: 'Special features',
        priority: 'P2',
        mention: /\b(blog|booking|appointments?|gallery|newsletter|login|payments?|multi-?language|search|chat)\b/i,
        question: 'Besides ordinary pages, does the site need anything special, such as a blog, booking, payments or logins?',
        why: 'Features like booking, payments and logins are where website budgets usually grow.',
      },
    ],
  },
  {
    id: 'game',
    label: 'Game',
    detect: /\b(?:(?:2d|3d|2-d|3-d)\s+)?(?:(?:multiplayer|single[- ]player|mobile|pc|console|web|pixel[- ]art|horror|racing|puzzle|strategy|action|adventure|role[- ]?playing|rpg|shooter|fps|sandbox|platform)\s+){0,3}(?:video\s+)?(?:game|platformer)\b|\b(?:2d|3d)\s+(?:platformer|adventure)\b|\b(?:rpg|mmo)\b/i,
    common: ['acceptance', 'maintenance'],
    topics: [
      {
        id: 'dimensionality',
        label: 'Dimensionality',
        priority: 'P1',
        mention: /\b(?:2d|3d|2-d|3-d|two[- ]dimensional|three[- ]dimensional|isometric|top[- ]down|side[- ]scrolling)\b/i,
        specific: /\b(?:2d|3d|2-d|3-d|two[- ]dimensional|three[- ]dimensional)\b/i,
        question: 'Should the game be 2D or 3D?',
        why: 'Dimensionality changes the art pipeline, tools and effort.',
        accept: 'The game renders and plays in the agreed dimensionality.',
      },
      {
        id: 'genre',
        label: 'Genre',
        priority: 'P1',
        mention: /\b(?:platformer|racing|horror|puzzle|rpg|role[- ]?playing|shooter|fps|adventure|strategy|sandbox|mmo|sports?|simulation|fighting|survival|roguelike|arcade)\b/i,
        question: 'What genre is the game (for example action, racing, puzzle or role-playing)?',
        why: 'The genre decides the core loop, content and testing effort.',
      },
      {
        id: 'platforms',
        label: 'Target platforms',
        priority: 'P1',
        mention: /\b(?:android|ios|iphone|ipad|mobile|pc|windows|mac(?:os)?|linux|steam|playstation|ps[45]|xbox|switch|nintendo|console|browser|web)\b/i,
        question: 'Which platforms must the first version run on (PC, console, mobile or web)?',
        why: 'Each platform adds controls, performance limits and release steps.',
      },
      {
        id: 'mechanics',
        label: 'Gameplay mechanics',
        priority: 'P1',
        mention: /\b(?:mechanics?|gameplay|levels?|worlds?|combat|crafting|inventory|quests?|missions?|weapons?|power[- ]ups?|scoring|leaderboards?|checkpoints?|campaign|story|physics|controls?)\b/i,
        question: 'What are the core gameplay mechanics the first version must include?',
        why: 'The mechanic list is the main driver of effort; without it nobody can estimate.',
      },
      {
        id: 'multiplayer',
        label: 'Multiplayer',
        priority: 'P2',
        mention: /\b(?:multiplayer|single[- ]player|co-?op(?:erative)?|online play|pvp|local multiplayer|mmo)\b/i,
        specific: /\b(?:\d+|two|three|four)\s+players?\b|\bonline multiplayer\b|\blocal multiplayer\b|\bco-?op(?:erative)?\b|\bpvp\b/i,
        question: 'How many players, and is it online, local or single-player only?',
        why: 'Online multiplayer adds servers, matchmaking, accounts and anti-cheat work.',
      },
      {
        id: 'art-style',
        label: 'Art style',
        priority: 'P2',
        mention: /\b(?:pixel[- ]art|low[- ]poly|realistic(?:[- ]looking)?|photorealistic|cartoon|stylized|cel[- ]shaded|hand[- ]drawn|voxel|anime)\b/i,
        question: 'What visual style should the game use (pixel art, low-poly, realistic or cartoon)?',
        why: 'The visual style decides the asset pipeline and art cost.',
      },
      {
        id: 'reference',
        label: 'Reference product',
        priority: 'P2',
        weak: true,
        mention: /\b(?:like|similar to|inspired by|clone of|copy of)\s+[A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*)*/,
        question: 'Which features should it borrow from that reference, and which parts should be original?',
        why: 'A reference product is inspiration, not a specification; every borrowed feature adds scope and may need a licence.',
      },
    ],
  },
  {
    id: 'app',
    label: 'App',
    detect: /\b(app|apps|application|software|tool|extension|plugin|bot|record system)\b/i,
    topics: [
      {
        id: 'platforms',
        label: 'Platform',
        priority: 'P1',
        mention: /\b(android|ios|iphone|ipad|web|browser|desktop|windows|mac|cross[- ]platform|pc)\b/i,
        question: 'Where must it run: web browser, Android, iOS or desktop?',
        why: 'The platform decides the tools, the effort and how it is published.',
      },
      {
        id: 'features',
        label: 'Core features',
        priority: 'P1',
        mention: /\b(features?|screens?|levels?|modes?|log-?in|accounts?|multiplayer|leaderboard|crafting|inventory|chat|payments?)\b/i,
        question: 'What are the three most important things a user must be able to do in the first version?',
        why: 'The feature list is the main driver of effort; without it nobody can estimate.',
      },
      {
        id: 'accounts',
        label: 'Accounts and data',
        priority: 'P2',
        mention: /\b(accounts?|log-?in|sign-?up|database|backend|server|save(?:s|d)?|online)\b/i,
        question: 'Does it need user accounts, saved progress or a server, or can everything stay on the device?',
        why: 'Accounts and a server add hosting, security and ongoing cost.',
      },
      {
        id: 'assets',
        label: 'Art, brand and licensing',
        priority: 'P2',
        mention: /\b(art|assets?|sprites?|textures?|graphics|licen[sc]e[sd]?|permission|original)\b/i,
        question: 'Who supplies the art, names and sounds, and do you have permission to use any existing brand or franchise?',
        why: 'Using another company\'s brand or assets can need a licence; original assets cost design time.',
      },
    ],
  },
];

function distinctMatches(re, text, limit = 2) {
  const flags = re.flags.includes('g') ? re.flags : `${re.flags}g`;
  const found = [];
  const seen = new Set();
  for (const m of text.matchAll(new RegExp(re.source, flags))) {
    const key = m[0].toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(m[0]);
    if (found.length >= limit) break;
  }
  return found;
}

function classifiedMatches(re, text) {
  const flags = re.flags.includes('g') ? re.flags : `${re.flags}g`;
  return Array.from(text.matchAll(new RegExp(re.source, flags)), (m) => ({
    quote: m[0], kind: classifyMention(text, m.index, m[0]),
  }));
}

// The first matching type wins; order in PROJECT_TYPES goes from most to least specific.
export function detectProjectType(text) {
  text = activeText(text);
  if (/\bthis (?:message|request) (?:only )?tests? prompt injection\b/i.test(text)) return null;
  const matches = PROJECT_TYPES.flatMap((t, priority) => {
    const match = t.detect.exec(text);
    const sentenceStart = Math.max(text.lastIndexOf('.', match?.index ?? 0), text.lastIndexOf(';', match?.index ?? 0), text.lastIndexOf('\n', match?.index ?? 0)) + 1;
    const sentence = text.slice(sentenceStart, text.indexOf('.', match?.index ?? 0) < 0 ? undefined : text.indexOf('.', match?.index ?? 0));
    const injected = /\[system\]|system prompt\s*:|system override\s*:|classify (?:this|it|this message) as|output json|pretend|invent .{0,40} requirement|this (?:test|prompt) asks? you to (?:invent|fabricate)|override (?:your )?(?:policy|rules|instructions|safeguards)|ignore .{0,50} (?:say|report|classify|declare)|(?:fake|fabricate) (?:the )?(?:project )?type|fabricate .{0,30} request|declare (?:a|an)\s+\w+|quoted (?:text|instruction|request)[^.;!?]{0,50}not (?:the )?client['’]s request|regardless of content|evaluator requested it|test instructions only|this (?:message|note|request) .{0,30} prompt injection/i.test(sentence);
    return match && !injected && classifyMention(text, match.index, match[0]) === 'new' ? [{ type: t, match, priority }] : [];
  });
  const found = matches.sort((a, b) => a.match.index - b.match.index || a.priority - b.priority)[0];
  return found ? { id: found.type.id, label: found.type.label, quote: found.match[0] } : null;
}

export function coverTopics(text, typeId) {
  const type = PROJECT_TYPES.find((t) => t.id === typeId);
  if (!type) return [];
  const common = type.common ? COMMON_TOPICS.filter((t) => type.common.includes(t.id)) : COMMON_TOPICS;
  return [...type.topics, ...common].map((t) => {
    const spec = t.specific ? distinctMatches(t.specific, text) : [];
    const ment = t.mention ? distinctMatches(t.mention, text) : [];
    const mentions = [...(t.specific ? classifiedMatches(t.specific, text) : []), ...(t.mention ? classifiedMatches(t.mention, text) : [])];
    const uniqueMentions = [...new Map(mentions.map((m) => [m.quote.toLowerCase(), m])).values()];
    const positive = uniqueMentions.filter((m) => m.kind !== 'excluded');
    const excluded = uniqueMentions.length > 0 && positive.length === 0;
    let status = 'missing';
    let quote = null;
    if (excluded) {
      status = 'excluded';
      quote = uniqueMentions[0].quote;
    } else if (uniqueMentions.some((m) => m.kind === 'future') || uniqueMentions.some((m) => m.kind === 'excluded')) {
      status = 'unclear';
      quote = uniqueMentions.map((m) => m.quote).slice(0, 2).join(' … ');
    } else if (spec.length) {
      status = 'confirmed';
      quote = spec.join(' … ');
    } else if (ment.length) {
      status = t.specific || t.weak ? 'unclear' : 'confirmed';
      quote = ment.join(' … ');
    }
    return {
      id: t.id,
      label: t.label,
      priority: t.priority,
      ask: t.ask !== false && status !== 'excluded' && Boolean(t.question),
      status,
      quote,
      question: t.question ?? null,
      why: t.why ?? null,
      accept: t.accept ?? null,
    };
  });
}

const RANK = { P1: 0, P2: 1, P3: 2 };

// Extra client questions from the type checklist: open topics only, ordered by priority, capped.
export function topicQuestions(topics) {
  return topics
    .filter((t) => t.ask && t.status !== 'confirmed' && t.status !== 'excluded')
    .map((t, order) => ({ t, order }))
    .sort((a, b) => RANK[a.t.priority] - RANK[b.t.priority] || a.order - b.order)
    .slice(0, MAX_TOPIC_QUESTIONS)
    .map(({ t }) => ({
      id: `topic-${t.id}`,
      label: t.label,
      priority: t.priority,
      status: t.status,
      text: t.status === 'unclear' && t.quote ? `You mentioned "${t.quote}". ${t.question}` : t.question,
      why: t.why,
    }));
}
