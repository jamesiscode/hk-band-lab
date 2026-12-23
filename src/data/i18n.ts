import type {
  InstrumentCategory,
  InstrumentId,
  Locale,
  ScaleId,
} from '../types/band';

export interface StudioCopy {
  appTitle: string;
  appSubtitle: string;
  langToggle: string;
  play: string;
  recordAudio: string;
  stopRecording: string;
  recordingInProgress: string;
  audioDownloaded: string;
  recordingUnavailable: string;
  shareBeat: string;
  shareLinkCopied: string;
  whoPlaying: string;
  whoPlayingPlaceholder: string;
  welcomeTitle: string;
  welcomePrivacyNote: string;
  stageOf: string;
  passportTitle: string;
  shareScanNick: string;
  greatJob: string;
  missionCompleteToast: string;
  levelCompleteToast: string;
  hearExample: string;
  guideMe: string;
  startMission: string;
  activeMission: string;
  nextMission: string;
  stepWord: string;
  coachLabel: string;
  tourButton: string;
  unlocksStagePrefix: string;
  levelUnlocksClue: string;
  overallProgress: string;
  missionsUnit: string;
  starterChipsLabel: string;
  startPlaying: string;
  saveNickname: string;
  editNickname: string;
  bandNicknameLabel: string;
  tour: string;
  tourTitle: string;
  tourSubtitle: string;
  openTour: string;
  viewTour: string;
  tryMission: string;
  visitStage: string;
  onStageNow: string;
  completedLabel: string;
  openDay1: string;
  bonusMastery: string;
  unlockedPrefix: string;
  andJoiner: string;
  shareNow: string;
  instrumentsUnit: string;
  copyLink: string;
  shareTitle: string;
  shareScanHint: string;
  stop: string;
  settings: string;
  band: string;
  close: string;
  resetSong: string;
  tapToPlay: string;
  instrumentMixer: string;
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
  stepsUnit: string;
  addSteps: string;
  removeSteps: string;
  stageBackdrop: string;
  stageUnlockedToastPrefix: string;
  tourNow: string;
  guestPassBadge: string;
  guestPassHint: string;
  unlockedLabel: string;
  lockedLabel: string;
  membersUnit: string;
  songsUnit: string;
  jukebox: string;
  inviteToStage: string;
  removeFromStage: string;
  keepOneMusicianToast: string;
  tapToRemoveFromStage: string;
  fullBand: string;
  fullBandTooltip: string;
  fullBandToast: string;
  resetToTwo: string;
  resetToTwoTooltip: string;
  resetToTwoToast: string;
  countIn: string;
  countInOn: string;
  countInOff: string;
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
  stageSubtitle: string;
  emptyStageHint: string;
  notesCount: string;
  offlineInstallTitle: string;
  offlineReadyBadge: string;
  offlineActiveBadge: string;
  installApp: string;
  iosInstallHint: string;
  shareOfflineTip: string;
  parentModeTitle: string;
  parentModeDesc: string;
  parentHoldToUnlock: string;
  parentHoldingCountdown: string;
  parentModeActivePill: string;
  parentReturnToEarned: string;
  parentModeEnabledToast: string;
  parentModeDisabledToast: string;
  pickerHeader: string;
  categories: Record<InstrumentCategory, string>;
  shortNames: Record<InstrumentId, string>;
}

export const I18N: Record<Locale, StudioCopy> = {
  zh: {
    appTitle: '香港小樂隊',
    appSubtitle: '中西合璧校園樂隊與節奏工作室',
    langToggle: 'EN',
    play: '播放',
    recordAudio: '錄音',
    stopRecording: '停止錄音',
    recordingInProgress: '錄音中...',
    audioDownloaded: '🎧 樂曲音訊已成功下載！',
    recordingUnavailable: '⚠️ 此裝置或瀏覽器暫不支援錄音，但仍可正常播放！',
    shareBeat: '分享',
    shareLinkCopied: '🔗 樂曲連結已複製！快發給同學一起聽！',
    whoPlaying: '今天誰來演奏？',
    whoPlayingPlaceholder: '例如：熊貓樂隊',
    welcomeTitle: '歡迎來到 HK Band Lab！幫你的樂隊起個暱稱吧！',
    welcomePrivacyNote: '起個有趣的樂隊名字 — 只會儲存在這部裝置上！',
    stageOf: '{nickname} 的舞台',
    passportTitle: '{nickname} 的香港巡迴護照',
    shareScanNick: '掃描收聽 {nickname} 的樂曲！',
    greatJob: '做得好，{nickname}！',
    missionCompleteToast: '🎉 {nickname}，任務完成：{mission}！',
    levelCompleteToast: '🏆 {nickname}，你完成了所有{level}任務！獲得{trophy}並解鎖{stage}！',
    hearExample: '聽範例',
    guideMe: '帶我做',
    startMission: '開始任務',
    activeMission: '進行中',
    nextMission: '下一個任務 →',
    stepWord: '步驟',
    coachLabel: '任務教練',
    tourButton: '巡迴任務',
    unlocksStagePrefix: '完成全部 7 個任務可解鎖',
    levelUnlocksClue: '完成「{level}」全部 7 個任務即可解鎖此舞台！',
    overallProgress: '總進度',
    missionsUnit: '個任務',
    starterChipsLabel: '或點擊快速選擇樂隊名稱：',
    startPlaying: '開始演奏！',
    saveNickname: '儲存名稱',
    editNickname: '更改樂隊名稱',
    bandNicknameLabel: '樂隊暱稱',
    tour: '巡迴任務',
    tourTitle: '香港小樂隊巡迴任務',
    tourSubtitle: '完成任務贏取徽章，解鎖香港經典舞台背景！',
    openTour: '開啟巡迴任務',
    viewTour: '查看巡迴',
    tryMission: '開始任務',
    visitStage: '前往舞台',
    onStageNow: '目前舞台',
    completedLabel: '已完成',
    openDay1: '首日開放',
    bonusMastery: '進階大師',
    unlockedPrefix: '解鎖',
    andJoiner: '及',
    shareNow: '分享二維碼',
    instrumentsUnit: '種樂器',
    copyLink: '複製連結',
    shareTitle: '分享你的節奏',
    shareScanHint: '用平板或手機相機掃描二維碼即可收聽！',
    stop: '停止',
    settings: '設定',
    band: '樂隊',
    close: '關閉',
    resetSong: '清空重設',
    tapToPlay: '點擊圓點編曲',
    instrumentMixer: '個別樂器混音',
    tempo: '速度',
    bpmUnit: 'BPM',
    masterVolume: '總音量',
    trackVolume: '音量',
    timeSignature: '拍子',
    scale: '音階',
    scales: {
      pentatonic: '五聲音階',
      major: 'C大調',
    },
    bars: '小節',
    barLabel: '小節',
    beatLabel: '拍',
    stepsUnit: '步',
    addSteps: '增加 4 步',
    removeSteps: '減少 4 步',
    stageBackdrop: '舞台背景',
    stageUnlockedToastPrefix: '解鎖新舞台：',
    tourNow: '立即前往',
    guestPassBadge: '客席演出通行證',
    guestPassHint: '正使用客席演出通行證 — 完成挑戰即可永久解鎖此舞台！',
    unlockedLabel: '已解鎖',
    lockedLabel: '未解鎖',
    membersUnit: '位樂手',
    songsUnit: '首歌',
    jukebox: '音樂庫',
    inviteToStage: '邀請上台',
    removeFromStage: '暫離舞台',
    keepOneMusicianToast: '舞台至少保留 1 位樂手，可在下方切換其他樂手！',
    tapToRemoveFromStage: '點擊請 {name} 暫離舞台',
    fullBand: '全團登場',
    fullBandTooltip: '邀請全部 10 位樂手登場',
    fullBandToast: '全體 10 位樂手已登台！',
    resetToTwo: '回歸二人組',
    resetToTwoTooltip: '返回預設二人組',
    resetToTwoToast: '已回歸 2 人預設樂隊！',
    countIn: '預備拍',
    countInOn: '預備拍：開（播放前數拍）',
    countInOff: '預備拍：關',
    addBar: '+ 加小節',
    removeBar: '- 減小節',
    duplicateBar: '複製小節',
    clearTrack: '清除',
    bandMembers: '樂隊成員',
    bandMembersHint: '點擊切換上台演奏的小樂手',
    inBand: '在舞台上',
    joinBand: '加入樂隊',
    mute: '靜音',
    solo: '獨奏',
    mutedBadge: '已靜音',
    soloBadge: '獨奏中',
    upToOneMin: '最長 1:00',
    maxReached: '已達 1:00 上限',
    stageSubtitle: '維多利亞港校園舞台',
    emptyStageHint: '舞台暫時沒有樂手，點擊下方小樂手邀請他們上台吧！',
    notesCount: '音符',
    offlineInstallTitle: '離線使用與安裝',
    offlineReadyBadge: '已就緒 — 無需 Wi-Fi 亦可使用',
    offlineActiveBadge: '離線模式啟用中',
    installApp: '安裝應用程式',
    iosInstallHint: '手機 / 平板：瀏覽器選單（分享或 ⋮）→ 加入主畫面',
    shareOfflineTip: '離線提示：同學需先在 Wi-Fi 下開啟一次 HK Band Lab，才可離線掃描收聽。',
    parentModeTitle: '家長 / 老師模式',
    parentModeDesc: '臨時解鎖全部 10 個舞台與 32 首樂曲供示範使用，不會覆蓋或清除孩子的已解鎖進度。',
    parentHoldToUnlock: '長按 3 秒解鎖全部舞台與樂曲',
    parentHoldingCountdown: '繼續按住 {sec} 秒…',
    parentModeActivePill: '家長模式啟用中 — 全部 10 個舞台與 32 首樂曲已解鎖',
    parentReturnToEarned: '恢復已解鎖進度',
    parentModeEnabledToast: '🔓 家長 / 老師模式已啟用：全部 10 個舞台與 32 首樂曲已解鎖！',
    parentModeDisabledToast: '🔒 已恢復孩子原本的已解鎖進度。',
    pickerHeader: '選擇香港舞台',
    categories: {
      percussion: '敲擊樂器',
      classroom: '課堂樂器',
      chinese: '中樂樂器',
    },
    shortNames: {
      woodblock: '木魚',
      triangle_tambourine: '三角鐵',
      chinese_drum: '大鼓',
      xylophone: '木琴',
      recorder: '牧童笛',
      piano_melodica: '口風琴',
      guitar_bass: '結他',
      guzheng: '古箏',
      erhu: '二胡',
      dizi: '笛子',
    },
  },
  en: {
    appTitle: 'HK Band',
    appSubtitle: 'Bilingual Classroom & Chinese Fusion Rhythm Studio',
    langToggle: '繁體中文',
    play: 'Play',
    recordAudio: 'Record Audio',
    stopRecording: 'Stop Recording',
    recordingInProgress: 'Recording...',
    audioDownloaded: '🎧 Beat audio downloaded!',
    recordingUnavailable: '⚠️ Recording is not supported on this browser, but playback still works!',
    shareBeat: 'Share',
    shareLinkCopied: '🔗 Beat link copied to clipboard! Share it with classmates!',
    whoPlaying: "Who's playing?",
    whoPlayingPlaceholder: 'e.g. Panda Band',
    welcomeTitle: 'Welcome to HK Band Lab! What should we call your band?',
    welcomePrivacyNote: 'Pick a fun nickname — just for your band on this device!',
    stageOf: "{nickname}'s Stage",
    passportTitle: "{nickname}'s HK Tour Passport",
    shareScanNick: "Scan to hear {nickname}'s beat!",
    greatJob: 'Great job, {nickname}!',
    missionCompleteToast: '🎉 Great job, {nickname}! Mission complete: {mission}!',
    levelCompleteToast: '🏆 {nickname}, all {level} missions done! You earned the {trophy} and unlocked {stage}!',
    hearExample: 'Hear Example',
    guideMe: 'Guide Me',
    startMission: 'Start Mission',
    activeMission: 'In progress',
    nextMission: 'Next Mission →',
    stepWord: 'Step',
    coachLabel: 'Mission Coach',
    tourButton: 'Tour',
    unlocksStagePrefix: 'Finish all 7 missions to unlock',
    levelUnlocksClue: 'Complete all 7 {level} missions to unlock this stage!',
    overallProgress: 'Overall progress',
    missionsUnit: 'missions',
    starterChipsLabel: 'Or tap a quick starter name:',
    startPlaying: 'Start Playing!',
    saveNickname: 'Save Name',
    editNickname: 'Edit band nickname',
    bandNicknameLabel: 'Band Nickname',
    tour: 'Tour',
    tourTitle: 'HK Band Tour',
    tourSubtitle: 'Complete missions to earn badges and unlock iconic Hong Kong stages!',
    openTour: 'Open HK Band Tour',
    viewTour: 'View Tour',
    tryMission: 'Try Mission',
    visitStage: 'Visit Stage',
    onStageNow: 'On Stage',
    completedLabel: 'Completed',
    openDay1: 'Open Day 1',
    bonusMastery: 'Bonus Mastery',
    unlockedPrefix: 'Unlocked',
    andJoiner: '&',
    shareNow: 'Share Beat QR',
    instrumentsUnit: 'instruments',
    copyLink: 'Copy Link',
    shareTitle: 'Share your beat',
    shareScanHint: 'Scan with a tablet or phone camera to listen!',
    stop: 'Stop',
    settings: 'Settings',
    band: 'Band',
    close: 'Close',
    resetSong: 'Reset',
    tapToPlay: 'Tap dots to make music',
    instrumentMixer: 'Instrument Mixer',
    tempo: 'Tempo',
    bpmUnit: 'BPM',
    masterVolume: 'Master',
    trackVolume: 'Vol',
    timeSignature: 'Meter',
    scale: 'Scale',
    scales: {
      pentatonic: 'Pentatonic',
      major: 'C Major',
    },
    bars: 'Bars',
    barLabel: 'Bar',
    beatLabel: 'Beat',
    stepsUnit: 'Steps',
    addSteps: 'Add 4 steps',
    removeSteps: 'Remove 4 steps',
    stageBackdrop: 'Stage Backdrop',
    stageUnlockedToastPrefix: 'New Stage Unlocked:',
    tourNow: 'Tour Now!',
    guestPassBadge: 'Guest Performance Pass',
    guestPassHint:
      'Temporary Guest Pass — complete the challenge to unlock permanently!',
    unlockedLabel: 'Unlocked',
    lockedLabel: 'Locked',
    membersUnit: 'members',
    songsUnit: 'songs',
    jukebox: 'Jukebox',
    inviteToStage: 'Invite to stage',
    removeFromStage: 'Send off stage',
    keepOneMusicianToast: 'Keep at least 1 musician on stage — tap someone below to swap!',
    tapToRemoveFromStage: 'Tap to remove {name} from stage',
    fullBand: 'Full Band',
    fullBandTooltip: 'Invite all 10 band members',
    fullBandToast: 'All 10 band members are on stage!',
    resetToTwo: 'Reset to 2',
    resetToTwoTooltip: 'Return to starter duo',
    resetToTwoToast: 'Back to the 2-piece starter band!',
    countIn: 'Count',
    countInOn: 'Count-In: ON',
    countInOff: 'Count-In: OFF',
    addBar: '+ Add Bar',
    removeBar: '- Remove Bar',
    duplicateBar: 'Duplicate Bar',
    clearTrack: 'Clear',
    bandMembers: 'Band Members',
    bandMembersHint: 'Toggle which bandmates appear and play on stage',
    inBand: 'On Stage',
    joinBand: 'Add to Band',
    mute: 'Mute',
    solo: 'Solo',
    mutedBadge: 'Muted',
    soloBadge: 'Solo',
    upToOneMin: 'Up to 1:00',
    maxReached: '1:00 Cap Reached',
    stageSubtitle: 'Victoria Harbour School Stage',
    emptyStageHint: 'Stage is quiet — tap any bandmate below to invite them on stage!',
    notesCount: 'notes',
    offlineInstallTitle: 'Offline & Install',
    offlineReadyBadge: 'Offline Ready — works without Wi-Fi',
    offlineActiveBadge: 'Offline Mode Active',
    installApp: 'Install App',
    iosInstallHint: 'Phone / Tablet: Browser menu (Share or ⋮) → Add to Home Screen',
    shareOfflineTip: 'Offline tip: Classmates need HK Band Lab opened once on Wi-Fi first before scanning offline.',
    parentModeTitle: 'Parent / Teacher Mode',
    parentModeDesc: 'Temporarily unlock all 10 stages & 32 songs for demos without erasing earned progress.',
    parentHoldToUnlock: 'Hold 3s to Unlock All Stages & Songs',
    parentHoldingCountdown: 'Keep holding {sec}s…',
    parentModeActivePill: 'Parent Mode Active — All 10 Stages & 32 Songs Unlocked',
    parentReturnToEarned: 'Return to Earned Progress',
    parentModeEnabledToast: '🔓 Parent / Teacher Mode active: all 10 stages & 32 songs unlocked!',
    parentModeDisabledToast: '🔒 Returned to earned progress.',
    pickerHeader: 'Choose HK Stage',
    categories: {
      percussion: 'Percussion',
      classroom: 'Classroom',
      chinese: 'Chinese',
    },
    shortNames: {
      woodblock: 'Woodblock',
      triangle_tambourine: 'Triangle',
      chinese_drum: 'Drum',
      xylophone: 'Xylophone',
      recorder: 'Recorder',
      piano_melodica: 'Melodica',
      guitar_bass: 'Guitar',
      guzheng: 'Guzheng',
      erhu: 'Erhu',
      dizi: 'Flute',
    },
  },
};
