/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trees, 
  Waves, 
  AlertTriangle, 
  Sun, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  BookOpen, 
  Play, 
  Volume2, 
  VolumeX, 
  HelpCircle,
  Award,
  Heart
} from 'lucide-react';
import { STAGES } from './data';
import { Quiz, Stage } from './types';

export default function App() {
  const [gameState, setGameState] = useState<'title' | 'stage_select' | 'quiz' | 'explanation' | 'gameover' | 'ending'>('title');
  const [clearedStages, setClearedStages] = useState<string[]>([]);
  const [selectedStage, setSelectedStage] = useState<Stage | null>(null);
  const [shuffledQuizzes, setShuffledQuizzes] = useState<Quiz[]>([]);
  const [currentQuizIndex, setCurrentQuizIndex] = useState<number>(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null); // 1, 2, 3
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.5); // 0.0 ~ 1.0
  const [wrongAnswersCount, setWrongAnswersCount] = useState<number>(0);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);

  const bgmRef = useRef<HTMLAudioElement | null>(null);

  // BGM管理
  useEffect(() => {
    // 状態に応じたBGMソースの決定
    let src = '/quizBGM.m4a';
    if (gameState === 'title') {
      src = '/titleBGM.m4a';
    } else if (gameState === 'ending') {
      src = '/clearBGM.m4a';
    } else if (gameState === 'gameover') {
      src = '/gameoverBGM.m4a';
    }

    if (!bgmRef.current) {
      bgmRef.current = new Audio();
      bgmRef.current.loop = true;
    }

    const audio = bgmRef.current;

    // ソースが変更された場合のみ再読み込み
    const currentSrcPath = audio.src ? new URL(audio.src, window.location.origin).pathname : '';
    if (currentSrcPath !== src) {
      audio.src = src;
      audio.load();
    }

    // ミュート状態と音量の反映
    audio.muted = isMuted;
    audio.volume = isMuted ? 0 : volume;

    // 再生処理 (ブラウザの自動再生ブロックに対応)
    const playBgm = () => {
      audio.play().catch(err => {
        console.log('Autoplay blocked or audio error:', err);
      });
    };

    playBgm();

    // ユーザーインタラクション時にBGMが停止していれば再生を再試行する
    const handleInteraction = () => {
      if (audio.paused && !isMuted) {
        playBgm();
      }
    };

    window.addEventListener('click', handleInteraction);
    window.addEventListener('keydown', handleInteraction);

    return () => {
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
  }, [gameState, isMuted, volume]);

  // コンポーネントのアンマウント時にBGMを停止
  useEffect(() => {
    return () => {
      if (bgmRef.current) {
        bgmRef.current.pause();
        bgmRef.current = null;
      }
    };
  }, []);

  // 全ステージクリア判定
  useEffect(() => {
    if (clearedStages.length === STAGES.length && gameState === 'stage_select') {
      const timer = setTimeout(() => {
        setGameState('ending');
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [clearedStages, gameState]);

  // ステージ選択時のクイズシャッフル
  const startStage = (stage: Stage) => {
    setSelectedStage(stage);
    // クイズデータのディープコピー & シャッフル
    const shuffled = [...stage.quizzes].sort(() => Math.random() - 0.5);
    setShuffledQuizzes(shuffled);
    setCurrentQuizIndex(0);
    setSelectedAnswer(null);
    setWrongAnswersCount(0); // 誤答数をリセット
    setGameState('quiz');
  };

  // 各種回答選択時の処理
  const handleSelectAnswer = (answerIndex: number) => {
    if (selectedAnswer !== null) return; // 二重回答防止
    setSelectedAnswer(answerIndex);
    
    const isCorrect = answerIndex === shuffledQuizzes[currentQuizIndex].answer;
    if (!isCorrect) {
      setWrongAnswersCount(prev => prev + 1); // 誤答数をカウント
    }
    
    // 解説表示ステートへ
    setTimeout(() => {
      setGameState('explanation');
    }, 1200);
  };

  // 解説画面からの次へのステップ
  const handleNextStep = () => {
    if (!shuffledQuizzes[currentQuizIndex] || selectedAnswer === null) return;
    
    setSelectedAnswer(null);

    // 2回以上間違えていたらゲームオーバーへ
    if (wrongAnswersCount >= 2) {
      setGameState('gameover');
    } else {
      if (currentQuizIndex < 4) {
        // 次の問題へ進む（1ミス目でもそのまま続行可能）
        setCurrentQuizIndex(prev => prev + 1);
        setGameState('quiz');
      } else {
        // 全5問終了時点でミスが1回以下ならステージクリア
        if (selectedStage && !clearedStages.includes(selectedStage.id)) {
          setClearedStages(prev => [...prev, selectedStage.id]);
        }
        setGameState('stage_select');
      }
    }
  };

  // ゲームオーバーからの復帰 (そのステージの1問目からやり直し)
  const restartStage = () => {
    if (selectedStage) {
      startStage(selectedStage);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans selection:bg-emerald-500/30 overflow-hidden relative">
      {/* グローバル音量調整やリセット */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-3 bg-neutral-900/80 border border-neutral-800 px-3 py-2 rounded-full shadow-lg">
        <button 
          onClick={() => setIsMuted(!isMuted)} 
          className="p-1 rounded-full text-neutral-400 hover:text-white transition-colors shrink-0"
          title={isMuted ? "ミュート解除" : "ミュート"}
          id="btn-mute"
        >
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
        <input 
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={isMuted ? 0 : volume}
          onChange={(e) => {
            const val = parseFloat(e.target.value);
            setVolume(val);
            if (val > 0 && isMuted) {
              setIsMuted(false);
            } else if (val === 0 && !isMuted) {
              setIsMuted(true);
            }
          }}
          className="w-16 sm:w-24 h-1 bg-neutral-750 rounded-lg appearance-none cursor-pointer accent-emerald-500 focus:outline-none"
          title="BGM音量"
          id="volume-slider"
        />
      </div>

      {/* メイン画面のアニメーション遷移 */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 relative z-10 w-full max-w-4xl mx-auto">
        <AnimatePresence mode="wait">
          {/* TITLE SCREEN */}
          {gameState === 'title' && (
            <motion.div 
              key="title"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center space-y-8 py-12"
              id="title-container"
            >
              <div className="space-y-4">
                <div className="flex justify-center gap-3 text-emerald-400">
                  <Trees className="w-10 h-10 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <Waves className="w-10 h-10 animate-bounce" style={{ animationDelay: '200ms' }} />
                  <AlertTriangle className="w-10 h-10 animate-bounce" style={{ animationDelay: '400ms' }} />
                </div>
                <h1 className="text-4xl md:text-6xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent px-4">
                  環境サバイバル<br className="sm:hidden" /> クイズ
                </h1>
                <p className="text-sm md:text-base text-neutral-400 max-w-lg mx-auto leading-relaxed">
                  大自然の謎、深海の驚異、そして突如訪れる災害。<br />
                  あなたの知識を試す3つの環境ステージに挑戦し、すべての謎を解き明かしてください。
                </p>
              </div>

              <div className="p-4 bg-orange-950/40 border border-orange-500/20 rounded-xl text-xs text-orange-200 max-w-md mx-auto space-y-1">
                <p className="font-semibold">⚠️ サバイバルルール</p>
                <p>各ステージ一律5問。2問間違えると即終了・最初からやり直し！</p>
                <p className="text-orange-300/80 font-medium">※ライフは2つ。1問の間違いは耐えることができます！</p>
              </div>

              <motion.button
                onClick={() => setGameState('stage_select')}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold rounded-full shadow-lg shadow-emerald-500/20 text-lg flex items-center justify-center gap-2 mx-auto"
                id="btn-game-start"
              >
                <Play className="w-5 h-5 fill-current" />
                ゲームを開始する
              </motion.button>
            </motion.div>
          )}

          {/* STAGE SELECTION */}
          {gameState === 'stage_select' && (
            <motion.div 
              key="stage_select"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full space-y-8"
              id="stage-select-container"
            >
              <div className="text-center space-y-2">
                <span className="text-xs uppercase tracking-widest text-emerald-400 font-bold bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-900">
                  STAGE SELECT
                </span>
                <h2 className="text-2xl md:text-4xl font-bold text-neutral-100">
                  挑戦する環境を選択してください
                </h2>
                <p className="text-xs md:text-sm text-neutral-400">
                  3つの部屋すべてを制覇し、この空間から脱出しましょう。
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {STAGES.map((stage) => {
                  const isCleared = clearedStages.includes(stage.id);
                  let Icon = Trees;
                  let cardHoverBorder = "hover:border-emerald-500/40";
                  let accentColorText = "text-emerald-400";
                  let glowBg = "group-hover:bg-emerald-500/5";

                  if (stage.id === 'ocean') {
                    Icon = Waves;
                    cardHoverBorder = "hover:border-cyan-500/40";
                    accentColorText = "text-cyan-400";
                    glowBg = "group-hover:bg-cyan-500/5";
                  } else if (stage.id === 'disaster') {
                    Icon = AlertTriangle;
                    cardHoverBorder = "hover:border-amber-500/40";
                    accentColorText = "text-amber-400";
                    glowBg = "group-hover:bg-amber-500/5";
                  }

                  return (
                    <motion.div
                      key={stage.id}
                      whileHover={{ y: -5 }}
                      onClick={() => startStage(stage)}
                      className={`group cursor-pointer rounded-2xl bg-neutral-900 border-2 ${isCleared ? 'border-emerald-600/40' : 'border-neutral-800'} ${cardHoverBorder} p-6 flex flex-col justify-between transition-all duration-300 relative overflow-hidden`}
                      id={`stage-card-${stage.id}`}
                    >
                      <div className={`absolute inset-0 ${glowBg} transition-colors duration-300 pointer-events-none`} />
                      
                      {/* クリアバッジ、または未クリア表示 */}
                      <div className="flex justify-between items-start mb-6">
                        <div className={`p-3 rounded-xl bg-neutral-950 border border-neutral-800 ${accentColorText}`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        {isCleared ? (
                          <div className="flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2 py-1 rounded border border-emerald-900">
                            <Sparkles className="w-3.5 h-3.5" />
                            クリア
                          </div>
                        ) : (
                          <div className="text-xs text-neutral-500 font-bold uppercase tracking-widest">
                            未制覇
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 mb-6">
                        <h3 className="text-xl font-bold text-neutral-100 flex items-center gap-2">
                          {stage.name}
                        </h3>
                        <p className="text-xs text-neutral-400 leading-relaxed">
                          {stage.description}
                        </p>
                      </div>

                      <div className="mt-auto pt-4 border-t border-neutral-800/60 flex items-center justify-between text-xs font-semibold text-neutral-400 group-hover:text-neutral-200">
                        <span>全 5 問 / 時間無制限</span>
                        <span className={`transition-transform duration-300 group-hover:translate-x-1 ${accentColorText}`}>
                          挑戦する →
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="pt-8 border-t border-neutral-900/60 flex flex-col sm:flex-row items-center justify-between gap-4">
                {clearedStages.length > 0 ? (
                  <p className="text-xs md:text-sm text-neutral-400">
                    現在の進捗: <span className="font-bold text-emerald-400">{clearedStages.length} / 3</span> ステージクリア
                  </p>
                ) : (
                  <div className="hidden sm:block" />
                )}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setGameState('title')}
                  className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 text-neutral-300 font-semibold rounded-xl text-sm flex items-center justify-center gap-2 shadow-md hover:border-neutral-700 transition-colors"
                  id="btn-stage-select-back"
                >
                  <RotateCcw className="w-4 h-4" />
                  タイトル画面に戻る
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* ACTIVE QUIZ SCREEN */}
          {gameState === 'quiz' && selectedStage && (
            <motion.div 
              key="quiz"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full flex flex-col gap-6"
              id="quiz-container"
            >
              {/* 各独自ステージに応じた背景フレーム演出 */}
              <div className={`rounded-3xl p-6 md:p-8 bg-gradient-to-b ${selectedStage.bgGradient} border-2 border-neutral-800 flex flex-col gap-6 relative shadow-2xl overflow-hidden`}>
                <div className={`absolute inset-0 ${selectedStage.bgDecorativeClasses} pointer-events-none`} />

                {/* ヘッダー情報 */}
                <div className="flex justify-between items-center z-10">
                  <div className="flex items-center gap-2.5">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-neutral-900/80 border border-neutral-800 text-neutral-300">
                      {selectedStage.name}
                    </span>
                    <span className="text-neutral-400 text-xs">
                      問 {currentQuizIndex + 1} / 5
                    </span>
                    {/* 残りライフ表示 */}
                    <div className="flex items-center gap-1 bg-neutral-900/80 px-2 py-1 rounded-full border border-neutral-800 ml-1">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold px-1">LIFE:</span>
                      <div className="flex gap-1 pr-1">
                        {Array.from({ length: 2 }).map((_, i) => (
                          <Heart 
                            key={i} 
                            className={`w-3.5 h-3.5 transition-all ${
                              i < (2 - wrongAnswersCount) 
                                ? 'text-red-500 fill-red-500 scale-100' 
                                : 'text-neutral-800 scale-90 opacity-40'
                            }`} 
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <button 
                      onClick={() => setShowExitConfirm(true)}
                      className="text-xs text-neutral-400 hover:text-red-400 transition-colors bg-neutral-900/60 px-2.5 py-1 rounded border border-neutral-800"
                    >
                      リタイア
                    </button>
                  </div>
                </div>

                {/* プログレスバー */}
                <div className="w-full bg-neutral-900/60 rounded-full h-1.5 border border-neutral-800 z-10 overflow-hidden">
                  <div 
                    className={`h-full bg-emerald-400 transition-all duration-300`} 
                    style={{ width: `${((currentQuizIndex + 1) / 5) * 100}%` }}
                  />
                </div>

                {/* 問題文 */}
                <div className="my-4 z-10 space-y-3">
                  <div className="flex items-start gap-3">
                    <HelpCircle className="w-6 h-6 text-emerald-400 shrink-0 mt-1" />
                    <h3 className="text-lg md:text-2xl font-bold leading-relaxed text-white">
                      {shuffledQuizzes[currentQuizIndex]?.question}
                    </h3>
                  </div>
                </div>

                {/* 3択の選択肢 */}
                <div className="flex flex-col gap-3.5 z-10">
                  {shuffledQuizzes[currentQuizIndex]?.options.map((option, index) => {
                    const isSelected = selectedAnswer === (index + 1);
                    const isCorrect = (index + 1) === shuffledQuizzes[currentQuizIndex]?.answer;
                    
                    let btnStyle = "bg-neutral-900/90 border-neutral-800 text-neutral-300 hover:bg-neutral-800/80 hover:border-neutral-700";
                    if (selectedAnswer !== null) {
                      if (isSelected) {
                        btnStyle = isCorrect
                          ? "bg-emerald-950/80 border-emerald-500 text-emerald-200"
                          : "bg-red-950/80 border-red-500 text-red-200";
                      } else {
                        btnStyle = "bg-neutral-900/40 border-neutral-800/40 text-neutral-500 cursor-not-allowed";
                      }
                    }

                    return (
                      <motion.button
                        key={index}
                        whileHover={selectedAnswer === null ? { scale: 1.01 } : {}}
                        whileTap={selectedAnswer === null ? { scale: 0.99 } : {}}
                        onClick={() => handleSelectAnswer(index + 1)}
                        disabled={selectedAnswer !== null}
                        className={`w-full p-4 md:p-5 rounded-2xl border-2 text-left text-sm md:text-base font-semibold leading-relaxed transition-all flex items-center gap-3 ${btnStyle}`}
                        id={`btn-option-${index + 1}`}
                      >
                        <span className={`w-6 h-6 rounded-lg font-mono text-xs flex items-center justify-center shrink-0 border 
                          ${selectedAnswer !== null && isSelected
                            ? isCorrect ? 'bg-emerald-500 border-emerald-400 text-neutral-950' : 'bg-red-500 border-red-400 text-neutral-950'
                            : 'bg-neutral-950 border-neutral-800 text-neutral-400'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <span className="flex-1">{option}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* EXPLANATION SCREEN (ANSWERS & EXPLANATIONS) */}
          {gameState === 'explanation' && selectedStage && (
            <motion.div 
              key="explanation"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="w-full flex flex-col gap-6"
              id="explanation-container"
            >
              <div className="rounded-3xl p-6 md:p-8 bg-neutral-900 border-2 border-neutral-800 flex flex-col gap-6 relative shadow-2xl">
                {/* ヘッダー情報 */}
                <div className="flex justify-between items-center pb-2 border-b border-neutral-800">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-neutral-950 border border-neutral-800 text-neutral-400">
                      {selectedStage.name}
                    </span>
                    <span className="text-neutral-500 text-xs">
                      解説 / 問 {currentQuizIndex + 1} of 5
                    </span>
                  </div>
                  {/* 残りライフ表示 */}
                  <div className="flex items-center gap-1 bg-neutral-950 px-2 py-0.5 rounded-full border border-neutral-800">
                    <span className="text-[9px] uppercase tracking-wider text-neutral-500 font-bold px-1">LIFE:</span>
                    <div className="flex gap-1 pr-1">
                      {Array.from({ length: 2 }).map((_, i) => (
                        <Heart 
                          key={i} 
                          className={`w-3 h-3 transition-all ${
                            i < (2 - wrongAnswersCount) 
                              ? 'text-red-500 fill-red-500 scale-100' 
                              : 'text-neutral-800 scale-90 opacity-40'
                          }`} 
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* 演出判定 */}
                {selectedAnswer === shuffledQuizzes[currentQuizIndex]?.answer ? (
                  <div className="flex items-center gap-3 text-emerald-400 bg-emerald-950/50 p-4 border border-emerald-900/60 rounded-2xl">
                    <CheckCircle2 className="w-8 h-8 shrink-0" />
                    <div>
                      <h4 className="font-bold text-lg">正解！</h4>
                      <p className="text-xs text-emerald-300">その通り！知識が役立ちました。</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 text-red-400 bg-red-950/50 p-4 border border-red-900/60 rounded-2xl">
                    <XCircle className="w-8 h-8 shrink-0" />
                    <div>
                      <h4 className="font-bold text-lg">不正解...</h4>
                      <p className="text-xs text-red-300">間違った行動は危険を招きます。</p>
                    </div>
                  </div>
                )}

                {/* 出題した問題の復習 */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-neutral-500 uppercase tracking-widest block">
                    Q. 問題
                  </span>
                  <p className="text-sm md:text-base text-neutral-300 font-semibold leading-relaxed">
                    {shuffledQuizzes[currentQuizIndex]?.question}
                  </p>
                </div>

                {/* 選択肢と正解 */}
                <div className="p-4 bg-neutral-950 rounded-2xl border border-neutral-800 space-y-1.5 text-xs">
                  <p className="text-neutral-400">
                    あなたの解答: <span className={`font-bold ${selectedAnswer === shuffledQuizzes[currentQuizIndex]?.answer ? 'text-emerald-400' : 'text-red-400'}`}>
                      {shuffledQuizzes[currentQuizIndex]?.options[(selectedAnswer || 1) - 1]}
                    </span>
                  </p>
                  {selectedAnswer !== shuffledQuizzes[currentQuizIndex]?.answer && (
                    <p className="text-neutral-400">
                      正しい解答: <span className="font-bold text-emerald-400">
                        {shuffledQuizzes[currentQuizIndex]?.options[shuffledQuizzes[currentQuizIndex].answer - 1]}
                      </span>
                    </p>
                  )}
                </div>

                <hr className="border-neutral-800" />

                {/* 解説本文 */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-amber-400 font-bold">
                    <BookOpen className="w-5 h-5" />
                    <h5>防災・環境データの真実</h5>
                  </div>
                  <p className="text-sm text-neutral-300 leading-relaxed bg-neutral-950/50 p-4 rounded-xl border border-neutral-800/60">
                    {shuffledQuizzes[currentQuizIndex]?.explanation}
                  </p>
                </div>

                {/* 次へのボタン */}
                <div className="pt-2 flex justify-end">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleNextStep}
                    className={`px-6 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 ${
                      wrongAnswersCount >= 2
                        ? 'bg-red-500 hover:bg-red-400 text-neutral-950'
                        : selectedAnswer === shuffledQuizzes[currentQuizIndex]?.answer
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950'
                          : 'bg-amber-500 hover:bg-amber-400 text-neutral-950'
                    }`}
                    id="btn-explanation-next"
                  >
                    {wrongAnswersCount >= 2 ? (
                      'ゲームオーバー画面へ'
                    ) : (
                      currentQuizIndex === 4 ? 'ステージをクリアして戻る' : '次の問題へ進む'
                    )}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {/* GAMEOVER SCREEN */}
          {gameState === 'gameover' && selectedStage && (
            <motion.div 
              key="gameover"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center space-y-6 max-w-md mx-auto"
              id="gameover-container"
            >
              <div className="flex justify-center">
                <div className="p-4 bg-red-950/60 border-2 border-red-500 rounded-full text-red-400 animate-pulse">
                  <XCircle className="w-16 h-16" />
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-red-500 font-extrabold uppercase tracking-widest text-sm">
                  GAME OVER
                </span>
                <h2 className="text-3xl font-extrabold text-neutral-100">
                  サバイバル失敗...
                </h2>
                <p className="text-sm text-neutral-400 leading-relaxed">
                  間違った選択は、自らの安全や環境への破壊に直結してしまいます。<br />
                  解説を元に、正しい知識でリトライしましょう！
                </p>
              </div>

              <div className="p-4 bg-neutral-900 border border-neutral-800 rounded-2xl text-left text-xs mb-4">
                <p className="text-neutral-400">脱出目標ステージ: <span className="font-bold text-neutral-200">{selectedStage.name}</span></p>
                <p className="text-neutral-400">到達進行度: <span className="font-bold text-red-400">問 {currentQuizIndex + 1} / 5</span></p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={restartStage}
                  className="px-6 py-3.5 bg-neutral-100 hover:bg-white text-neutral-950 font-bold rounded-xl flex items-center justify-center gap-2"
                  id="btn-gameover-retry"
                >
                  <RotateCcw className="w-5 h-5" />
                  もう一度最初から挑戦
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setGameState('stage_select')}
                  className="px-6 py-3.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 font-semibold rounded-xl"
                  id="btn-gameover-back"
                >
                  ステージ選択に戻る
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* ENDING SCREEN (ALL CLEAR & ESCAPE THE ROOM) */}
          {gameState === 'ending' && (
            <motion.div 
              key="ending"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center space-y-10 py-10 w-full max-w-xl mx-auto relative"
              id="ending-container"
            >
              {/* 美しい太陽の光のような背景演出 */}
              <div className="absolute -inset-10 bg-radial-gradient from-amber-500/10 via-transparent to-transparent pointer-events-none animate-pulse" />

              <div className="space-y-4 relative z-10">
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="flex justify-center"
                >
                  <div className="w-24 h-24 bg-gradient-to-tr from-amber-400 to-yellow-200 text-neutral-950 rounded-full flex items-center justify-center shadow-xl shadow-amber-500/30 animate-spin-slow">
                    <Sun className="w-14 h-14" />
                  </div>
                </motion.div>

                <span className="text-amber-400 font-bold tracking-widest uppercase text-xs">
                  CONGRATULATIONS / ESCAPE SUCCESS
                </span>
                <h1 className="text-3xl md:text-5xl font-black text-white leading-tight">
                  部屋からの脱出成功！
                </h1>
                
                <p className="text-sm md:text-base text-neutral-300 leading-relaxed max-w-lg mx-auto">
                  ついにすべての部屋（森林・海洋・災害）の環境クイズを完全制覇しました！<br />
                  固く閉ざされていた無機質な部屋のドアが開き、心地よい風と共にまぶしい太陽の光があなたを包み込みます。
                </p>

                <p className="text-xs md:text-sm text-amber-300/80 max-w-md mx-auto leading-relaxed bg-amber-955/20 p-4 border border-amber-500/20 rounded-2xl">
                  あなたがこの部屋で得た自然環境や防災に関する正しい知識は、現実世界でもあなたや周りの大切な人々を救う大きな光（道標）となるはずです。
                </p>
              </div>

              <div className="space-y-3 relative z-10">
                <div className="flex items-center justify-center gap-1.5 text-xs text-neutral-400">
                  <Award className="w-4 h-4 text-emerald-400" />
                  <span>環境サバイバル検定：マスタークリア</span>
                </div>

                <div className="flex gap-4 justify-center">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setClearedStages([]);
                      setGameState('title');
                    }}
                    className="px-8 py-4 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-neutral-950 font-bold rounded-full shadow-lg shadow-amber-500/20 flex items-center gap-2"
                    id="btn-ending-reset"
                  >
                    <RotateCcw className="w-5 h-5" />
                    最初からプレイする
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="py-4 text-center text-xs text-neutral-600 border-t border-neutral-900/60 w-full relative z-10 px-6">
        <p>© 2026 環境サバイバルクイズ | 事実検証済み防災ゲーム</p>
      </footer>

      {/* CONFIRM EXIT RETIRE DIALOG */}
      <AnimatePresence>
        {showExitConfirm && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-neutral-900 border border-neutral-800 p-6 rounded-2xl max-w-xs md:max-w-md w-full space-y-4"
              id="confirm-retire-dialog"
            >
              <h4 className="text-lg font-bold text-neutral-100 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                リタイアしますか？
              </h4>
              <p className="text-xs md:text-sm text-neutral-400 leading-relaxed">
                現在のステージの進行状況（問 {currentQuizIndex + 1}）はすべて破棄されます。よろしいですか？
              </p>
              <div className="flex gap-3 justify-end text-xs font-bold">
                <button 
                  onClick={() => setShowExitConfirm(false)}
                  className="px-4 py-2 rounded bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                >
                  続ける
                </button>
                <button 
                  onClick={() => {
                    setShowExitConfirm(false);
                    setGameState('stage_select');
                  }}
                  className="px-4 py-2 rounded bg-red-500 hover:bg-red-400 text-neutral-950"
                  id="btn-confirm-retire-yes"
                >
                  リタイアする
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
