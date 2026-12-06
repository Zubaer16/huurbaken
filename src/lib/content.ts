export const locales = ['nl', 'en'] as const
export type Locale = (typeof locales)[number]

export function isLocale(value: string): value is Locale {
  return value === 'nl' || value === 'en'
}

export const content = {
  en: {
    title: 'Sell your rented property directly',
    description:
      'Huurbaken buys rented homes and residential buildings in Germany directly from their owners.',
    skip: 'Skip to content',
    home: 'Home',
    menu: 'Site menu',
    nav: ['What we buy', 'How it works', 'FAQ'],
    cta: 'Tell us about your property',
    eyebrow: 'DIRECT PROPERTY BUYER · GERMANY',
    hero: 'Sell your property with tenants in place.',
    intro:
      'We buy rented apartments, homes and residential buildings in Germany directly from their owners. Start by telling us a little about yours.',
    imageAlt: 'Historic apartment buildings on a residential street in Leipzig',
    imageCaption: 'Illustrative streetscape · Leipzig, Germany',
    heroNote: 'No obligation to proceed.',
    principles: [
      'Direct sale',
      'Tenants can stay',
      'No documents to get started',
    ],
    buyLabel: 'WHAT WE BUY',
    buyTitle: 'From one apartment to a whole building.',
    buyIntro:
      'We consider properties across Germany, including those with existing tenancy agreements.',
    properties: [
      {
        title: 'Apartments',
        body: 'One rented flat, or several units in the same building.',
      },
      { title: 'Houses', body: 'Rented single-family and two-family homes.' },
      {
        title: 'Apartment buildings',
        body: 'Residential buildings with multiple rented units.',
      },
    ],
    processLabel: 'HOW IT WORKS',
    processTitle: 'A straightforward sale, one step at a time.',
    steps: [
      {
        title: 'Tell us about your property',
        body: 'Share the location, the type of property and how we can reach you.',
      },
      {
        title: 'Talk through the details',
        body: 'We contact you to discuss the property, the tenancies and your plans for the sale.',
      },
      {
        title: 'Consider an offer',
        body: 'If the property is a fit, we can make an offer. You decide whether to move forward.',
      },
    ],
    faqTitle: 'Questions owners ask.',
    faq: [
      {
        question: 'How do you assess a property?',
        answer:
          'We consider the property type, location, condition and existing tenancies before deciding whether we can make an offer.',
      },
      {
        question: 'What happens after I send an enquiry?',
        answer:
          'You’ll see a confirmation on this page once your enquiry has been received.',
      },
      {
        question: 'Can I sell while tenants are in place?',
        answer:
          'Yes. We consider homes and buildings with tenants in place and factor existing tenancy agreements into our review.',
      },
      {
        question: 'Do I need documents for the first enquiry?',
        answer:
          'No. Start with the property type, its town or postcode and your contact details. We can ask for further information when we speak.',
      },
      {
        question: 'Does sending an enquiry commit me to selling?',
        answer:
          'An enquiry starts a conversation. You can decide later whether to consider an offer.',
      },
    ],
    contactLabel: 'PROPERTY ENQUIRY',
    contactTitle: 'Let’s talk about your property.',
    contactIntro:
      'Tell us where it is and how to reach you. We’ll use those details to follow up on your enquiry.',
    dataNotice:
      'Please share only the information needed for your enquiry. Do not include personal information about tenants.',
    form: {
      name: 'Full name',
      email: 'Email',
      phone: 'Phone',
      location: 'Town or postcode',
      propertyType: 'Property type',
      select: 'Select a property type',
      message: 'Anything else? (optional)',
      types: {
        apartment: 'Apartment',
        house: 'House',
        building: 'Apartment building',
        other: 'Other',
      },
      hint: 'At least one contact method is required: email or phone.',
      requiredNote: 'Fields marked * are required.',
      noScript: 'Enable JavaScript to send your enquiry.',
      conflict:
        'We couldn’t confirm this submission. Your details are still here. Please try again.',
      button: 'Send enquiry',
      pending: 'Sending…',
      success: 'Your enquiry has been received.',
      invalid: 'Check the highlighted fields and try again.',
      limited: 'Too many enquiries. Wait 15 minutes before trying again.',
      unavailable:
        'We couldn’t save your enquiry. Please try again in a moment.',
      errors: {
        name: 'Enter your full name.',
        email: 'Enter a valid email address.',
        phone: 'Enter a valid phone number.',
        contact: 'Enter an email address or phone number.',
        location: 'Enter a town or postcode.',
        propertyType: 'Choose a property type.',
        message: 'Use 1,200 characters or fewer.',
      },
    },
    footer: 'Direct buyer of rented property in Germany.',
    privacyTitle: 'Privacy',
    privacy:
      'We store the information you submit to assess your property enquiry and contact you about it. Authorized administrators can access and export enquiries for this purpose. To prevent misuse, we use a technical identifier derived from your IP address to limit repeated submissions. Enquiries are eligible for deletion after seven days; deletion is not automatic. Backup copies may be retained for longer.',
  },
  nl: {
    title: 'Verkoop uw verhuurde woning rechtstreeks',
    description:
      'Huurbaken koopt verhuurde woningen en woongebouwen in Duitsland rechtstreeks van de eigenaar.',
    skip: 'Naar de inhoud',
    home: 'Startpagina',
    menu: 'Sitemenu',
    nav: ['Wat we kopen', 'Hoe het werkt', 'Veelgestelde vragen'],
    cta: 'Vertel ons over uw pand',
    eyebrow: 'DIRECTE VASTGOEDKOPER · DUITSLAND',
    hero: 'Verkoop uw pand terwijl de huurders blijven.',
    intro:
      'Wij kopen verhuurde appartementen, huizen en woongebouwen in Duitsland rechtstreeks van de eigenaar. Vertel ons om te beginnen iets over uw pand.',
    imageAlt: 'Historische appartementen aan een woonstraat in Leipzig',
    imageCaption: 'Illustratief straatbeeld · Leipzig, Duitsland',
    heroNote: 'Geheel vrijblijvend.',
    principles: [
      'Rechtstreekse verkoop',
      'Huurders kunnen blijven',
      'Geen documenten nodig om te starten',
    ],
    buyLabel: 'WAT WE KOPEN',
    buyTitle: 'Van één appartement tot een heel woongebouw.',
    buyIntro:
      'We bekijken woningen in heel Duitsland, ook als er al huurovereenkomsten lopen.',
    properties: [
      {
        title: 'Appartementen',
        body: 'Eén verhuurd appartement of meerdere woningen in hetzelfde gebouw.',
      },
      {
        title: 'Huizen',
        body: 'Verhuurde eengezinswoningen en huizen met twee wooneenheden.',
      },
      {
        title: 'Woongebouwen',
        body: 'Appartementengebouwen met meerdere verhuurde woningen.',
      },
    ],
    processLabel: 'HOE HET WERKT',
    processTitle: 'In drie stappen naar een mogelijk bod.',
    steps: [
      {
        title: 'Vertel ons over uw pand',
        body: 'Deel de locatie, het type pand en hoe we u kunnen bereiken.',
      },
      {
        title: 'Bespreek de details',
        body: 'We nemen contact met u op om het pand, de verhuur en uw verkoopplannen te bespreken.',
      },
      {
        title: 'Overweeg een bod',
        body: 'Als het pand bij ons past, kunnen we een bod uitbrengen. U beslist of u verder wilt.',
      },
    ],
    faqTitle: 'Vragen van eigenaren.',
    faq: [
      {
        question: 'Hoe beoordelen jullie een pand?',
        answer:
          'We kijken naar het type pand, de locatie, de staat en de lopende verhuur om te bepalen of we een bod kunnen doen.',
      },
      {
        question: 'Wat gebeurt er na mijn aanvraag?',
        answer:
          'Zodra uw aanvraag is ontvangen, ziet u op deze pagina een bevestiging.',
      },
      {
        question: 'Kan ik verkopen terwijl er huurders in het pand wonen?',
        answer:
          'Ja. We bekijken ook verhuurde woningen en gebouwen en nemen lopende huurovereenkomsten mee in onze beoordeling.',
      },
      {
        question: 'Heb ik documenten nodig voor mijn eerste aanvraag?',
        answer:
          'Nee. Het type pand, de plaats of postcode en uw contactgegevens zijn voldoende. Eventuele aanvullende informatie bespreken we later.',
      },
      {
        question: 'Zit ik na een aanvraag ergens aan vast?',
        answer:
          'Een aanvraag is het begin van een gesprek. U beslist later of u een bod wilt overwegen.',
      },
    ],
    contactLabel: 'VRIJBLIJVENDE AANVRAAG',
    contactTitle: 'Laten we praten over uw pand.',
    contactIntro:
      'Vertel ons waar het pand staat en hoe we u kunnen bereiken. Met die gegevens kunnen we reageren op uw aanvraag.',
    dataNotice:
      'Deel alleen de informatie die nodig is voor uw aanvraag. Vermeld geen persoonsgegevens van huurders.',
    form: {
      name: 'Volledige naam',
      email: 'E-mailadres',
      phone: 'Telefoonnummer',
      location: 'Plaats of postcode',
      propertyType: 'Type pand',
      select: 'Kies het type pand',
      message: 'Iets toevoegen? (optioneel)',
      types: {
        apartment: 'Appartement',
        house: 'Huis',
        building: 'Woongebouw',
        other: 'Anders',
      },
      hint: 'Ten minste één contactmethode is verplicht: e-mail of telefoon.',
      requiredNote: 'Velden met * zijn verplicht.',
      noScript: 'Schakel JavaScript in om uw aanvraag te versturen.',
      conflict:
        'We konden deze aanvraag niet bevestigen. Uw gegevens staan er nog. Probeer het opnieuw.',
      button: 'Verstuur aanvraag',
      pending: 'Bezig met versturen…',
      success: 'Uw aanvraag is ontvangen.',
      invalid: 'Controleer de gemarkeerde velden en probeer het opnieuw.',
      limited: 'Te veel aanvragen. Wacht 15 minuten en probeer het opnieuw.',
      unavailable:
        'We konden uw aanvraag niet opslaan. Probeer het zo nog eens.',
      errors: {
        name: 'Vul uw volledige naam in.',
        email: 'Vul een geldig e-mailadres in.',
        phone: 'Vul een geldig telefoonnummer in.',
        contact: 'Vul een e-mailadres of telefoonnummer in.',
        location: 'Vul een plaats of postcode in.',
        propertyType: 'Kies het type pand.',
        message: 'Gebruik maximaal 1.200 tekens.',
      },
    },
    footer: 'Directe koper van verhuurd vastgoed in Duitsland.',
    privacyTitle: 'Privacy',
    privacy:
      'Wij slaan de gegevens die u verstrekt op om uw vastgoedaanvraag te beoordelen en hierover contact met u op te nemen. Bevoegde beheerders kunnen aanvragen voor dit doel inzien en exporteren. Om misbruik te voorkomen, beperken we herhaalde inzendingen met een technische identificatiecode die is afgeleid van uw IP-adres. Aanvragen komen na zeven dagen in aanmerking voor verwijdering; dit gebeurt niet automatisch. Back-ups kunnen langer worden bewaard.',
  },
}

export type FormContent = (typeof content)[Locale]['form']
