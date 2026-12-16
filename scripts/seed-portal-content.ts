import 'dotenv/config';
import {sql} from 'drizzle-orm';
import * as s from '../src/server/db/schema';
import {connect, type ScriptDb} from './db-client';

export async function seedPortalContent(db: ScriptDb, createdBy?: string) {
  const [{n: gCount}] = (await db.execute(sql`SELECT count(*)::int AS n FROM gallery_item`)).rows as [{n: number}];
  if (gCount === 0) {
    await db.insert(s.galleryItem).values([
      {
        title: 'Patratu Valley & Reservoir Corridor',
        titleHi: 'पतरातू घाटी और जलाशय क्षेत्र',
        caption: 'Patratu Block · Green infrastructure & eco-livelihood initiatives.',
        captionHi: 'पतरातू प्रखंड · हरित अवसंरचना और आजीविका पहल।',
        category: 'HERO',
        blockName: 'Patratu',
        imageUrl: '/gallery/patratu-valley.webp',
        sourceCredit: 'Wikimedia Commons · CC BY-SA 4.0',
        ctaHref: '/projects?block=Patratu',
        showInHero: true,
        sortOrder: 1,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'Rajrappa Cultural & Community Hub',
        titleHi: 'रजरप्पा सांस्कृतिक एवं सामुदायिक क्षेत्र',
        caption: 'Chitarpur Block · Drinking water, sanitation & rural facilities.',
        captionHi: 'चितरपुर प्रखंड · पेयजल, स्वच्छता और ग्रामीण सुविधाएँ।',
        category: 'HERO',
        blockName: 'Chitarpur',
        imageUrl: '/gallery/rajrappa-temple.webp',
        sourceCredit: 'Wikimedia Commons · CC0',
        ctaHref: '/projects?block=Chitarpur',
        showInHero: true,
        sortOrder: 2,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'Patratu Dam Water Resource Zone',
        titleHi: 'पतरातू बांध जल संसाधन क्षेत्र',
        caption: 'Patratu Block · Water conservation & watershed sustainability.',
        captionHi: 'पतरातू प्रखंड · जल संरक्षण और जलागम स्थिरता।',
        category: 'HERO',
        blockName: 'Patratu',
        imageUrl: '/gallery/patratu-dam.webp',
        sourceCredit: 'Wikimedia Commons · CC BY-SA 4.0',
        ctaHref: '/projects?sector=WATER_SANITATION',
        showInHero: true,
        sortOrder: 3,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'Damodar River Basin, Ramgarh',
        titleHi: 'दामोदर नदी बेसिन, रामगढ़',
        caption: 'Chitarpur Block · Clean riverfront & community nutrition programmes.',
        captionHi: 'चितरपुर प्रखंड · स्वच्छ नदी तट और सामुदायिक पोषण कार्यक्रम।',
        category: 'HERO',
        blockName: 'Chitarpur',
        imageUrl: '/gallery/damodar-rajrappa.webp',
        sourceCredit: 'Wikimedia Commons · CC BY-SA 3.0',
        ctaHref: '/impact',
        showInHero: true,
        sortOrder: 4,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'Ramgarh – Chutupalu Hill Corridor',
        titleHi: 'रामगढ़ – चुटूपालू पहाड़ी क्षेत्र',
        caption: 'Ramgarh Block · Afforestation, solar energy & rural connectivity.',
        captionHi: 'रामगढ़ प्रखंड · वनीकरण, सौर ऊर्जा और ग्रामीण संपर्क।',
        category: 'DISTRICT',
        blockName: 'Ramgarh',
        imageUrl: '/gallery/ramgarh-hills.webp',
        sourceCredit: 'Wikimedia Commons · CC BY-SA 3.0',
        ctaHref: '/projects?block=Ramgarh',
        showInHero: true,
        sortOrder: 5,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'Damodar–Bhairavi Confluence',
        titleHi: 'दामोदर–भैरवी संगम स्थल',
        caption: 'Chitarpur Block · District water & ecological conservation focus.',
        captionHi: 'चितरपुर प्रखंड · ज़िला जल एवं पारिस्थितिकी संरक्षण क्षेत्र।',
        category: 'DISTRICT',
        blockName: 'Chitarpur',
        imageUrl: '/gallery/damodar-bhairavi-confluence.webp',
        sourceCredit: 'Wikimedia Commons · CC BY 2.0',
        ctaHref: '/map',
        showInHero: false,
        sortOrder: 6,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
    ]);
  }

  const [{n: aCount}] = (await db.execute(sql`SELECT count(*)::int AS n FROM award_entry`)).rows as [{n: number}];
  if (aCount === 0) {
    await db.insert(s.awardEntry).values([
      {
        title: 'Best Green & Ecological Conservation Initiative (Demo)',
        titleHi: 'सर्वश्रेष्ठ हरित एवं पारिस्थितिकी संरक्षण पहल (डेमो)',
        awardYear: '2025-26',
        category: 'Environment & Sustainability',
        recipientName: 'Chotanagpur Power Generation Corp (Demo)',
        projectTitle: 'Miyawaki Plantation & Catchment Greening, Patratu',
        blockName: 'Patratu',
        summary: 'Recognized for 91% first-year sapling survival across five community patches with transparent audit records.',
        summaryHi: 'पाँच सामुदायिक क्षेत्रों में 91% पौधों के जीवित रहने और पारदर्शी ऑडिट रिकॉर्ड के लिए सम्मानित।',
        citationRef: 'RGH-CSR-AWD/2025-26/01',
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'Excellence in School Digital Infrastructure (Demo)',
        titleHi: 'विद्यालय डिजिटल अवसंरचना में उत्कृष्टता (डेमो)',
        awardYear: '2025-26',
        category: 'Education & Digital Literacy',
        recipientName: 'Damodar Valley Steelworks Ltd (Demo)',
        projectTitle: 'Smart Classrooms for Government High Schools',
        blockName: 'Ramgarh',
        summary: 'Honored for upgrading 12 government secondary schools with interactive panels and teacher training.',
        summaryHi: '12 सरकारी माध्यमिक विद्यालयों में स्मार्ट कक्षाएँ और शिक्षक प्रशिक्षण स्थापित करने हेतु सम्मानित।',
        citationRef: 'RGH-CSR-AWD/2025-26/02',
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'Rural Drinking Water & Community Ownership Award (Demo)',
        titleHi: 'ग्रामीण पेयजल एवं सामुदायिक भागीदारी पुरस्कार (डेमो)',
        awardYear: '2024-25',
        category: 'Water & Sanitation',
        recipientName: 'Sahyog Gramin Vikas Samiti (Demo)',
        projectTitle: 'Solar Dual-Pump Piped Water Schemes, Dulmi',
        blockName: 'Dulmi',
        summary: 'Awarded for commissioning six solar dual-pump systems and training village water committees.',
        summaryHi: 'छह सौर पेयजल इकाइयों के निर्माण और ग्राम जल समितियों के प्रशिक्षण के लिए पुरस्कृत।',
        citationRef: 'RGH-CSR-AWD/2024-25/04',
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
    ]);
  }

  const [{n: nCount}] = (await db.execute(sql`SELECT count(*)::int AS n FROM news_item`)).rows as [{n: number}];
  if (nCount === 0) {
    await db.insert(s.newsItem).values([
      {
        title: 'District CSR Conclave & FY 2025-26 Proposal Review Schedule (Demo)',
        titleHi: 'ज़िला CSR सम्मेलन एवं वित्त वर्ष 2025-26 प्रस्ताव समीक्षा कार्यक्रम (डेमो)',
        category: 'CIRCULAR',
        summary: 'Line departments are requested to upload DPR estimates and block coordinates ahead of the quarterly CSR review.',
        summaryHi: 'विभागों से अनुरोध है कि त्रैमासिक CSR समीक्षा से पूर्व DPR अनुमान और प्रखंड विवरण अपलोड करें।',
        publishedDate: '2026-12-01',
        referenceCode: 'DC-RGH/CSR/2026/088',
        linkUrl: '/projects',
        isPinned: true,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'Call for CSR Partnerships: Priority Drinking Water & Health Projects (Demo)',
        titleHi: 'CSR साझेदारी आमंत्रण: पेयजल और स्वास्थ्य प्राथमिकता परियोजनाएँ (डेमो)',
        category: 'NOTICE',
        summary: 'Verified corporate CSR funders can review open proposals across Gola, Mandu, and Dulmi blocks.',
        summaryHi: 'सत्यापित कॉर्पोरेट साझेदार गोला, मांडू और दुलमी प्रखंडों की खुली परियोजनाओं की समीक्षा कर सकते हैं।',
        publishedDate: '2026-11-18',
        referenceCode: 'RGH-CSR-CELL/2026/054',
        linkUrl: '/projects?funding=SEEKING',
        isPinned: true,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'District CSR Annual Impact & Utilization Summary Published (Demo)',
        titleHi: 'ज़िला CSR वार्षिक प्रभाव एवं उपयोगिता सारांश प्रकाशित (डेमो)',
        category: 'UPDATE',
        summary: 'Block-wise and Schedule VII sector-wise CSR data for FY 2024-25 and FY 2025-26 is available for download.',
        summaryHi: 'वित्त वर्ष 2024-25 और 2025-26 का प्रखंड एवं क्षेत्रवार CSR डेटा डाउनलोड के लिए उपलब्ध है।',
        publishedDate: '2026-10-25',
        referenceCode: 'RGH-CSR-REP/2026/19',
        linkUrl: '/reports',
        isPinned: false,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
      {
        title: 'NGO / Implementing Agency Onboarding & Verification Window Open (Demo)',
        titleHi: 'NGO / कार्यान्वयन एजेंसी पंजीकरण और सत्यापन खुला (डेमो)',
        category: 'EVENT',
        summary: 'Agencies holding valid CSR-1 registration may register online for District CSR Cell verification.',
        summaryHi: 'मान्य CSR-1 पंजीकरण वाली एजेंसियाँ ज़िला CSR प्रकोष्ठ के सत्यापन हेतु ऑनलाइन पंजीकरण कर सकती हैं।',
        publishedDate: '2026-10-05',
        referenceCode: 'RGH-CSR-ORG/2026/11',
        linkUrl: '/register',
        isPinned: false,
        isPublished: true,
        isDemo: true,
        createdBy: createdBy ?? null,
      },
    ]);
  }
}

if (process.argv[1]?.endsWith('seed-portal-content.ts')) {
  const {db, close} = connect();
  seedPortalContent(db)
    .then(() => {
      console.log('Seeded gallery_item, award_entry, and news_item.');
      return close();
    })
    .catch(async (e) => {
      console.error(e);
      await close();
      process.exit(1);
    });
}
