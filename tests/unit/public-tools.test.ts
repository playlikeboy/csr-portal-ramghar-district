import {describe, expect, it} from 'vitest';
import {csrObligation, twoPercentOf} from '@/lib/csr-obligation';
import {pickVoice, splitForSpeech} from '@/lib/speech';
import {isSuggestionBlock, suggestionMessage, SUGGESTION_BLOCKS} from '@/lib/suggestion';

const CRORE = 1_00_00_000;
const NONE = {netWorth: null, turnover: null, profits: [null, null, null]};

describe('csrObligation', () => {
  it('asks for two per cent of the three-year average profit', () => {
    const r = csrObligation({netWorth: null, turnover: null, profits: [100, 80, 120]});
    expect(r.averageProfit).toBe(100);
    expect(r.minimumSpend).toBe(2 * CRORE);
    expect(r.testsMet).toEqual(['netProfit']);
  });

  it('applies when any one limit is reached exactly, and not just below it', () => {
    expect(csrObligation({...NONE, netWorth: 500}).testsMet).toEqual(['netWorth']);
    expect(csrObligation({...NONE, turnover: 1000}).testsMet).toEqual(['turnover']);
    expect(csrObligation({...NONE, profits: [5, null, null]}).testsMet).toEqual(['netProfit']);
    expect(csrObligation({netWorth: 499.9, turnover: 999.9, profits: [4.9, 50, 50]}).testsMet).toEqual([]);
  });

  it('tests only the latest profit, so past profits alone create no duty', () => {
    expect(csrObligation({...NONE, profits: [4, 90, 90]}).minimumSpend).toBe(0);
  });

  it('averages only the years a young company has', () => {
    expect(csrObligation({...NONE, profits: [10, 20, null]}).averageProfit).toBe(15);
  });

  it('counts a loss year, and asks for nothing when the average is a loss', () => {
    expect(csrObligation({...NONE, netWorth: 600, profits: [-30, 10, 5]}).minimumSpend).toBe(0);
    expect(csrObligation({...NONE, profits: [30, -15, 15]}).averageProfit).toBe(10);
  });

  it('waits for a profit before it states an amount', () => {
    expect(csrObligation({...NONE, netWorth: 900}).minimumSpend).toBeNull();
    expect(csrObligation(NONE).minimumSpend).toBeNull();
  });

  it('needs a committee only above fifty lakh and an impact study from ten crore', () => {
    expect(csrObligation({...NONE, profits: [25, 25, 25]})).toMatchObject({minimumSpend: 50_00_000, needsCommittee: false});
    expect(csrObligation({...NONE, profits: [26, 26, 26]}).needsCommittee).toBe(true);
    expect(csrObligation({...NONE, profits: [499, 499, 499]}).mayNeedImpactStudy).toBe(false);
    expect(csrObligation({...NONE, profits: [500, 500, 500]})).toMatchObject({mayNeedImpactStudy: true, adminCap: 50_00_000});
  });

  it('never returns a negative amount', () => {
    expect(twoPercentOf(-4)).toBe(0);
  });
});

describe('splitForSpeech', () => {
  it('keeps every word, in order, in short pieces', () => {
    const text = 'पहला वाक्य यहाँ है। दूसरा वाक्य। '.repeat(20) + 'A long English sentence without a stop '.repeat(20);
    const pieces = splitForSpeech(text, 80);
    expect(Math.max(...pieces.map((p) => p.length))).toBeLessThanOrEqual(80);
    expect(pieces.join(' ').replace(/\s+/g, ' ')).toBe(text.replace(/\s+/g, ' ').trim());
  });

  it('keeps decimals together and returns nothing for blank text', () => {
    expect(splitForSpeech('₹2.50 Cr was spent.')).toEqual(['₹2.50 Cr was spent.']);
    expect(splitForSpeech('  \n ')).toEqual([]);
  });
});

describe('pickVoice', () => {
  const voice = (lang: string, localService = false) => ({lang, localService});
  it('prefers the Indian voice, then one on the device', () => {
    expect(pickVoice([voice('en-US', true), voice('en-IN')], 'en')?.lang).toBe('en-IN');
    expect(pickVoice([voice('en-GB'), voice('en_US', true)], 'en')?.lang).toBe('en_US');
  });
  it('finds no voice for a language the device lacks', () => {
    expect(pickVoice([voice('en-US', true)], 'hi')).toBeUndefined();
  });
});

describe('citizen suggestions', () => {
  it('knows the six blocks and refuses others', () => {
    expect(SUGGESTION_BLOCKS).toHaveLength(6);
    expect(isSuggestionBlock('Gola')).toBe(true);
    expect(isSuggestionBlock('Ranchi')).toBe(false);
    expect(isSuggestionBlock(null)).toBe(false);
  });
  it('writes place and sector above the need', () => {
    expect(suggestionMessage({block: 'Gola', sector: 'Healthcare', village: 'Barlanga', need: 'A clinic'})).toBe('Place: Barlanga, Gola block\nSector: Healthcare\n\nA clinic');
    expect(suggestionMessage({block: 'Mandu', sector: 'Sports', need: 'A ground'})).toMatch(/^Place: Mandu block\n/);
  });
});
