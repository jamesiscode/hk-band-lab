import type { InstrumentCategory, Locale, ScaleId } from '../types/band';

export interface StudioCopy {
  appTitle: string;
  appSubtitle: string;
  langToggle: string;
  play: string;
  stop: string;
  tempo: string;
  bpmUnit: string;
  masterVolume: string;
  trackVolume: string;
  timeSignature: string;
  scale: string;
  scales: Record<ScaleId, string>;
  bars: string;
  barLabel: string;
  beatLabel: string;
  addBar: string;
  removeBar: string;
  duplicateBar: string;
  clearTrack: string;
  bandMembers: string;
  bandMembersHint: string;
  inBand: string;
  joinBand: string;
  mute: string;
  solo: string;
  mutedBadge: string;
  soloBadge: string;
  upToOneMin: string;
  maxReached: string;
  fullBandOverview: string;
  stageSubtitle: string;
  stageTapHint: string;
  emptyStageHint: string;
  liveEditHint: string;
  activeSheet: string;
  notesCount: string;
  categories: Record<InstrumentCategory, string>;
}

export const I18N: Record<Locale, StudioCopy> = {
  zh: {
    appTitle: '香港小樂隊實驗室',
    appSubtitle: '中西合璧校園樂隊與節奏工作室',
    langToggle: 'EN',
    play: '播放',
    stop: '停止',
    tempo: '速度',
    bpmUnit: 'BPM',
    masterVolume: '總音量',
    trackVolume: '樂器音量',
    timeSignature: '拍子',
    scale: '音階',
    scales: {
      pentatonic: '五聲音階',
      major: 'C大調',
    },
    bars: '小節',
    barLabel: '小節',
    beatLabel: '拍',
    addBar: '+ 加小節',
    removeBar: '- 減小節',
    duplicateBar: '複製小節',
    clearTrack: '清除樂譜',
    bandMembers: '樂隊成員',
    bandMembersHint: '點擊切換上台成員，或選擇下方樂譜編寫節奏與旋律',
    inBand: '在舞台上',
    joinBand: '加入樂隊',
    mute: '靜音',
    solo: '獨奏',
    mutedBadge: '已靜音',
    soloBadge: '獨奏中',
    upToOneMin: '最長 1:00',
    maxReached: '已達 1:00 上限',
    fullBandOverview: '全樂隊總覽',
    stageSubtitle: '維多利亞港校園舞台',
    stageTapHint: '點擊舞台上的小樂手，即時試音並切換樂譜！',
    emptyStageHint: '舞台暫時沒有成員，請在下方「樂隊成員」點選小樂手上台演出！',
    liveEditHint: '播放時可直接點按方格、調校速度與音量，即時生效！',
    activeSheet: '正在編輯樂譜',
    notesCount: '音符格',
    categories: {
      percussion: '敲擊樂器',
      classroom: '課堂樂器',
      chinese: '中樂樂器',
    },
  },
  en: {
    appTitle: 'HK Kids Band Lab',
    appSubtitle: 'Bilingual Classroom & Chinese Fusion Rhythm Studio',
    langToggle: '繁體中文',
    play: 'Play',
    stop: 'Stop',
    tempo: 'Tempo',
    bpmUnit: 'BPM',
    masterVolume: 'Master',
    trackVolume: 'Volume',
    timeSignature: 'Meter',
    scale: 'Scale',
    scales: {
      pentatonic: 'Pentatonic',
      major: 'C Major',
    },
    bars: 'Bars',
    barLabel: 'Bar',
    beatLabel: 'Beat',
    addBar: '+ Add Bar',
    removeBar: '- Remove Bar',
    duplicateBar: 'Duplicate Bar',
    clearTrack: 'Clear Track',
    bandMembers: 'Band Members',
    bandMembersHint: 'Toggle bandmates on stage or pick an instrument to edit its sheet',
    inBand: 'On Stage',
    joinBand: 'Add to Band',
    mute: 'Mute',
    solo: 'Solo',
    mutedBadge: 'Muted',
    soloBadge: 'Solo',
    upToOneMin: 'Up to 1:00',
    maxReached: '1:00 Cap Reached',
    fullBandOverview: 'Full-Band Overview',
    stageSubtitle: 'Victoria Harbour School Stage',
    stageTapHint: 'Tap any bandmate on stage to hear a note & open their sheet!',
    emptyStageHint: 'No bandmates on stage yet — add an instrument from Band Members below!',
    liveEditHint: 'Edit notes, tempo, volume, or bars live while the band plays!',
    activeSheet: 'Editing Sheet',
    notesCount: 'cells',
    categories: {
      percussion: 'Percussion',
      classroom: 'Classroom',
      chinese: 'Chinese',
    },
  },
};
