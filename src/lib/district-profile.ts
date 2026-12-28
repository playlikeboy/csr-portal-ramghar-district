/**
 * Facts about Ramgarh district, taken from the official district website (ramgarh.nic.in) on 2026-12-28:
 * /history/, /whos-who/, /map-of-district/ and /administrative-setup/.
 * Officers are transferred often. Update `OFFICERS` and `PROFILE_CHECKED_ON` together.
 */
export interface Bilingual {
  en: string;
  hi: string;
}

export interface HistoryEvent {
  year: Bilingual;
  text: Bilingual;
}

export interface DistrictOfficer {
  /** As published by the district website. Names are not transliterated, to avoid misspelling them. */
  name: string;
  post: Bilingual;
}

export interface BlockOfficers {
  block: string;
  blockHi: string;
  developmentOfficer: string;
  circleOfficer: string;
}

export const PROFILE_CHECKED_ON = '2026-12-28';

export const DISTRICT_SOURCES = {
  history: 'https://ramgarh.nic.in/history/',
  officers: 'https://ramgarh.nic.in/whos-who/',
  map: 'https://ramgarh.nic.in/map-of-district/',
  setup: 'https://ramgarh.nic.in/administrative-setup/',
} as const;

export const DISTRICT_HISTORY: readonly HistoryEvent[] = [
  {year: {en: '1368', hi: '1368'}, text: {en: 'King Bagdeo Singh founds the Ramgarh estate.', hi: 'राजा बागदेव सिंह ने रामगढ़ राज की स्थापना की।'}},
  {year: {en: '1670', hi: '1670'}, text: {en: 'The capital moves to Ramgarh, after Sira, Urda and Badam.', hi: 'सिरा, उरदा और बादम के बाद राजधानी रामगढ़ आई।'}},
  {year: {en: '1771', hi: '1771'}, text: {en: 'The East India Company appoints Captain Camac as Military Collector.', hi: 'ईस्ट इंडिया कंपनी ने कैप्टन कैमक को सैन्य कलेक्टर नियुक्त किया।'}},
  {year: {en: '1805–06', hi: '1805–06'}, text: {en: 'Raja Ram Mohan Roy lives and works here.', hi: 'राजा राममोहन राय यहाँ रहे और काम किया।'}},
  {year: {en: '1857', hi: '1857'}, text: {en: 'Rupu Manjhi plays a leading part in the First War of Independence.', hi: 'प्रथम स्वतंत्रता संग्राम में रूपू मांझी की अहम भूमिका रही।'}},
  {year: {en: '1940', hi: '1940'}, text: {en: 'The 53rd session of the Indian National Congress meets here under Maulana Abul Kalam Azad.', hi: 'मौलाना अबुल कलाम आज़ाद की अध्यक्षता में कांग्रेस का 53वाँ अधिवेशन यहाँ हुआ।'}},
  {year: {en: '1991', hi: '1991'}, text: {en: 'Ramgarh becomes a subdivision.', hi: 'रामगढ़ अनुमंडल बना।'}},
  {year: {en: '12 Sep 2007', hi: '12 सितंबर 2007'}, text: {en: 'Ramgarh becomes a district with four blocks. Dulmi and Chitarpur are added later.', hi: 'चार प्रखंडों के साथ रामगढ़ ज़िला बना। दुलमी और चितरपुर बाद में जुड़े।'}},
];

/** What the Deputy Commissioner acts as, by kind of work. */
export const DC_ROLES: readonly {post: Bilingual; work: Bilingual}[] = [
  {post: {en: 'Collector', hi: 'कलेक्टर'}, work: {en: 'Revenue', hi: 'राजस्व'}},
  {post: {en: 'District Development Commissioner', hi: 'ज़िला विकास आयुक्त'}, work: {en: 'Development works', hi: 'विकास कार्य'}},
  {post: {en: 'District Magistrate', hi: 'ज़िला दंडाधिकारी'}, work: {en: 'Law and order', hi: 'विधि-व्यवस्था'}},
  {post: {en: 'District Election Officer', hi: 'ज़िला निर्वाचन पदाधिकारी'}, work: {en: 'Elections', hi: 'चुनाव'}},
];

export const DISTRICT_OFFICERS: readonly DistrictOfficer[] = [
  {name: 'Shri Rituraj, IAS', post: {en: 'Deputy Commissioner and District Magistrate', hi: 'उपायुक्त सह ज़िला दंडाधिकारी'}},
  {name: 'Shri Mukesh Kumar Lunayat, IPS', post: {en: 'Superintendent of Police', hi: 'पुलिस अधीक्षक'}},
  {name: 'Shri Ashish Agarwal, IAS', post: {en: 'Deputy Development Commissioner', hi: 'उप विकास आयुक्त'}},
  {name: 'Shri Nitish Kumar, IFS', post: {en: 'Divisional Forest Officer', hi: 'वन प्रमंडल पदाधिकारी'}},
  {name: 'Shri Vivek Singh, IDES', post: {en: 'Chief Executive Officer, Cantonment Board', hi: 'मुख्य अधिशासी अधिकारी, छावनी परिषद'}},
  {name: 'Shri Krishna Murari Tirkey', post: {en: 'Sub Divisional Officer', hi: 'अनुमंडल पदाधिकारी'}},
];

export const BLOCK_OFFICERS: readonly BlockOfficers[] = [
  {block: 'Ramgarh', blockHi: 'रामगढ़', developmentOfficer: 'Miss Rina Kujur', circleOfficer: 'Shri Ramesh Ravidas'},
  {block: 'Patratu', blockHi: 'पतरातू', developmentOfficer: 'Shri Manoj Kumar Gupta', circleOfficer: 'Shri Manoj Kumar Chaurasiya'},
  {block: 'Mandu', blockHi: 'मांडू', developmentOfficer: 'Shri Amit Mishra', circleOfficer: 'Smt. Tripti Vijaya Kujur'},
  {block: 'Gola', blockHi: 'गोला', developmentOfficer: 'Smt. Sudha Verma', circleOfficer: 'Shri Sita Ram Mahto'},
  {block: 'Dulmi', blockHi: 'दुलमी', developmentOfficer: 'Shri Amit Mishra', circleOfficer: 'Shri Kishori Yadav'},
  {block: 'Chitarpur', blockHi: 'चितरपुर', developmentOfficer: 'Shri Deepak Minz', circleOfficer: 'Shri Deepak Minz'},
];
