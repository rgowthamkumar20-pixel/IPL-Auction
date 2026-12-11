import React, { useState, useEffect, useRef } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';
import {
  Shield, Eye, Trophy, Volume2, VolumeX, Upload, Play, Pause,
  RotateCcw, Send, Sparkles, ArrowRightLeft, Search, Share2,
  Maximize2, Minimize2, Plus, Trash2, KeyRound, UserPlus, Users
} from 'lucide-react';

// ==========================================
// FIREBASE CONFIGURATION (Already Connected)
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyDya774ixaxCBhix4udyRDpEba8eNfzfYA",
  authDomain: "ipl-auction-6830e.firebaseapp.com",
  databaseURL: "https://ipl-auction-6830e-default-rtdb.firebaseio.com",
  projectId: "ipl-auction-6830e",
  storageBucket: "ipl-auction-6830e.firebasestorage.app",
  messagingSenderId: "398570842381",
  appId: "1:398570842381:web:6419ae5b5bc869f385e844",
  measurementId: "G-ER8X8Q426X"
};

let db = null;
const isFirebaseConfigured = firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY";
if (isFirebaseConfigured) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    db = getDatabase(app);
  } catch (e) {
    console.warn("Firebase fallback to local sync:", e);
  }
}

// ==========================================
// AUDIO SYNTHESIS & VOICE ENGINE
// ==========================================
const playTone = (freq, duration, type = 'sine', vol = 0.25) => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
};

const playHammerSound = (muted) => {
  if (muted) return;
  playTone(140, 0.18, 'triangle', 0.45);
  setTimeout(() => playTone(95, 0.28, 'sine', 0.5), 110);
};

const playBeepSound = (muted) => {
  if (muted) return;
  playTone(880, 0.12, 'sine', 0.25);
};

const announceVoice = (text, muted) => {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.02;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  } catch (e) {}
};

// ==========================================
// INITIAL DEFAULT DATA (ALL 10 IPL TEAMS)
// ==========================================
const DEFAULT_TEAMS = [
  { id: 'csk', name: 'Chennai Super Kings', short: 'CSK', color: '#FACC15', pin: '1001', owners: ['Owner 1'], primaryOwner: 'Owner 1', purse: 100, logo: '🦁' },
  { id: 'mi', name: 'Mumbai Indians', short: 'MI', color: '#38BDF8', pin: '1002', owners: ['Owner 2'], primaryOwner: 'Owner 2', purse: 100, logo: '🌀' },
  { id: 'rcb', name: 'Royal Challengers Bengaluru', short: 'RCB', color: '#EF4444', pin: '1003', owners: ['Owner 3'], primaryOwner: 'Owner 3', purse: 100, logo: '👑' },
  { id: 'kkr', name: 'Kolkata Knight Riders', short: 'KKR', color: '#A855F7', pin: '1004', owners: ['Owner 4'], primaryOwner: 'Owner 4', purse: 100, logo: '⚔️' },
  { id: 'srh', name: 'Sunrisers Hyderabad', short: 'SRH', color: '#F97316', pin: '1005', owners: ['Owner 5'], primaryOwner: 'Owner 5', purse: 100, logo: '🦅' },
  { id: 'rr', name: 'Rajasthan Royals', short: 'RR', color: '#EC4899', pin: '1006', owners: ['Owner 6'], primaryOwner: 'Owner 6', purse: 100, logo: '💎' },
  { id: 'dc', name: 'Delhi Capitals', short: 'DC', color: '#3B82F6', pin: '1007', owners: ['Owner 7'], primaryOwner: 'Owner 7', purse: 100, logo: '🐯' },
  { id: 'pbks', name: 'Punjab Kings', short: 'PBKS', color: '#F43F5E', pin: '1008', owners: ['Owner 8'], primaryOwner: 'Owner 8', purse: 100, logo: '🛡️' },
  { id: 'lsg', name: 'Lucknow Super Giants', short: 'LSG', color: '#14B8A6', pin: '1009', owners: ['Owner 9'], primaryOwner: 'Owner 9', purse: 100, logo: '⚡' },
  { id: 'gt', name: 'Gujarat Titans', short: 'GT', color: '#6366F1', pin: '1010', owners: ['Owner 10'], primaryOwner: 'Owner 10', purse: 100, logo: '🔱' }
];

const INITIAL_PLAYERS = [
  { id: 'p1', name: 'Virat Kohli', role: 'BAT', country: 'IND', overseas: false, basePrice: 2.0, rating: 5, set: 'Marquee Set 1', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] },
  { id: 'p2', name: 'Jasprit Bumrah', role: 'BOWL', country: 'IND', overseas: false, basePrice: 2.0, rating: 5, set: 'Marquee Set 1', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] },
  { id: 'p3', name: 'Pat Cummins', role: 'BOWL', country: 'AUS', overseas: true, basePrice: 2.0, rating: 5, set: 'Marquee Set 1', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] },
  { id: 'p4', name: 'Heinrich Klaasen', role: 'WK', country: 'SA', overseas: true, basePrice: 2.0, rating: 5, set: 'Marquee Set 1', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] },
  { id: 'p5', name: 'Hardik Pandya', role: 'AR', country: 'IND', overseas: false, basePrice: 2.0, rating: 5, set: 'Marquee Set 1', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] },
  { id: 'p6', name: 'Rashid Khan', role: 'AR', country: 'AFG', overseas: true, basePrice: 2.0, rating: 5, set: 'Marquee Set 1', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] },
  { id: 'p7', name: 'Suryakumar Yadav', role: 'BAT', country: 'IND', overseas: false, basePrice: 2.0, rating: 5, set: 'Set 2: Batters', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] },
  { id: 'p8', name: 'Trent Boult', role: 'BOWL', country: 'NZ', overseas: true, basePrice: 1.5, rating: 4, set: 'Set 2: Batters', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] },
  { id: 'p9', name: 'Rohit Sharma', role: 'BAT', country: 'IND', overseas: false, basePrice: 2.0, rating: 5, set: 'Set 2: Batters', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] },
  { id: 'p10', name: 'MS Dhoni', role: 'WK', country: 'IND', overseas: false, basePrice: 2.0, rating: 5, set: 'Set 2: Batters', status: 'UPCOMING', soldTo: null, soldPrice: 0, nominatedBy: [] }
];

const INITIAL_STATE = {
  branding: {
    eventTitle: 'IPL MEGA AUCTION STUDIO',
    subtitle: 'OFFICIAL FRANCHISE BIDDING ARENA',
    eventLogo: '🏆',
    hostedBy: 'Hosted by League Organizers',
    contactInfo: 'Official Auction Room • Real-Time Live Sync'
  },
  pins: {
    admin: '0000',
    auctioneer: '1111'
  },
  settings: {
    maxPurse: 100,
    minSquad: 18,
    maxSquad: 25,
    maxOverseasSquad: 8,
    maxOverseasXI: 4,
    timerDuration: 20,
    turboMode: false,
    globalMute: false,
    timeoutActive: false,
    timeoutReason: 'Strategic Timeout — 2 Mins'
  },
  timeline: [
    { id: 't1', phase: 'Spin Wheel Allocation', window: 'Day 1 • 7:00 PM', status: 'COMPLETED' },
    { id: 't2', phase: 'Pre-Auction Trade Window', window: 'Days 2 - 15', status: 'ACTIVE' },
    { id: 't3', phase: 'Live Mega Auction', window: 'Day 16 • 6:00 PM', status: 'ACTIVE' },
    { id: 't4', phase: 'Post-Auction Trade & XI Lock', window: 'Days 17 - 30', status: 'UPCOMING' }
  ],
  teams: DEFAULT_TEAMS,
  players: INITIAL_PLAYERS,
  auction: {
    currentPlayerId: 'p1',
    currentBid: 2.0,
    highestBidder: null,
    timer: 20,
    timerRunning: false,
    skippedTeams: [],
    lastDeals: [],
    undoSnapshot: null
  },
  trades: [],
  chat: [
    { id: 'm1', channel: 'ALL', sender: 'System', teamId: 'ADMIN', text: 'Welcome to the Live Auction Arena! May the best strategist win.', time: 'Now' }
  ],
  submissions: {}
};

// ==========================================
// MAIN APPLICATION COMPONENT
// ==========================================
export default function App() {
  const [state, setState] = useState(() => {
    const saved = localStorage.getItem('ipl_auction_studio_v2');
    return saved ? { ...INITIAL_STATE, ...JSON.parse(saved) } : INITIAL_STATE;
  });

  const [role, setRole] = useState(null);
  const [myTeamId, setMyTeamId] = useState('');
  const [myOwnerName, setMyOwnerName] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [selectedTeamForLogin, setSelectedTeamForLogin] = useState(DEFAULT_TEAMS[0].id);

  const [activeTab, setActiveTab] = useState('STAGE');
  const [compactView, setCompactView] = useState(false);
  const [localMute, setLocalMute] = useState(false);
  const [chatTab, setChatTab] = useState('ALL');
  const [chatInput, setChatInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Spin Wheel State
  const [wheelNames, setWheelNames] = useState('Gowtham, Arun, Karthik, Vijay, Praveen, Sanjay, Deepak, Manoj, Suresh, Bala');
  const [spinning, setSpinning] = useState(false);
  const [wheelResult, setWheelResult] = useState([]);

  // Admin: Add New Team State
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamShort, setNewTeamShort] = useState('');
  const [newTeamLogo, setNewTeamLogo] = useState('🔥');
  const [newTeamColor, setNewTeamColor] = useState('#10B981');
  const [newTeamPin, setNewTeamPin] = useState('1011');
  const [newTeamOwners, setNewTeamOwners] = useState('New Owner');

  // Admin: Add Single Player State
  const [newPName, setNewPName] = useState('');
  const [newPRole, setNewPRole] = useState('BAT');
  const [newPCountry, setNewPCountry] = useState('IND');
  const [newPBase, setNewPBase] = useState(1.0);
  const [newPRating, setNewPRating] = useState(4);
  const [newPSet, setNewPSet] = useState('Custom Set');

  // Trade State
  const [tradeFromTeam, setTradeFromTeam] = useState('csk');
  const [tradeToTeam, setTradeToTeam] = useState('mi');
  const [tradeType, setTradeType] = useState('PLAYER_CASH');
  const [tradePlayerOut, setTradePlayerOut] = useState('');
  const [tradePlayerIn, setTradePlayerIn] = useState('');
  const [tradeCashAmount, setTradeCashAmount] = useState(4);

  // Squad Builder State
  const [selectedXI, setSelectedXI] = useState([]);
  const [selectedSubs, setSelectedSubs] = useState([]);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const isMuted = state.settings.globalMute || localMute;

  // Sync State Helper (Firebase + LocalStorage)
  const syncState = (updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      localStorage.setItem('ipl_auction_studio_v2', JSON.stringify(next));
      if (db) {
        set(ref(db, 'auctionStudio'), next).catch(() => {});
      }
      return next;
    });
  };

  // Listen to Firebase Realtime Database
  useEffect(() => {
    if (!db) return;
    const studioRef = ref(db, 'auctionStudio');
    const unsub = onValue(studioRef, (snapshot) => {
      const val = snapshot.val();
      if (val) {
        setState((prev) => ({
          ...INITIAL_STATE,
          ...val,
          pins: val.pins || prev.pins,
          branding: val.branding || prev.branding,
          settings: { ...INITIAL_STATE.settings, ...(val.settings || {}) },
          teams: val.teams || prev.teams,
          players: val.players || prev.players,
          chat: val.chat || prev.chat,
          trades: val.trades || []
        }));
      }
    });
    return () => unsub();
  }, []);

  // Countdown Timer & Last-5-Seconds Beep Engine
  useEffect(() => {
    if (!state.auction.timerRunning || state.settings.timeoutActive) return;
    const interval = setInterval(() => {
      syncState((prev) => {
        if (!prev.auction.timerRunning) return prev;
        const nextTime = prev.auction.timer - 1;
        if (nextTime <= 5 && nextTime > 0) {
          playBeepSound(prev.settings.globalMute || localMute);
        }
        if (nextTime <= 0) {
          return {
            ...prev,
            auction: { ...prev.auction, timer: 0, timerRunning: false }
          };
        }
        return {
          ...prev,
          auction: { ...prev.auction, timer: nextTime }
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [state.auction.timerRunning, state.settings.timeoutActive, localMute]);

  const currentPlayer = state.players.find((p) => p.id === state.auction.currentPlayerId) || state.players[0];
  const myTeam = state.teams.find((t) => t.id === myTeamId);
  const currentSetPlayers = state.players.filter((p) => p.set === currentPlayer?.set);
  const setDoneCount = currentSetPlayers.filter((p) => p.status !== 'UPCOMING').length;
  const setSoldCount = currentSetPlayers.filter((p) => p.status === 'SOLD').length;
  const setUnsoldCount = currentSetPlayers.filter((p) => p.status === 'UNSOLD').length;

  const getNextBidIncrement = (bid) => {
    if (bid < 2) return 0.2;
    if (bid < 5) return 0.25;
    return 0.5;
  };

  // ==========================================
  // LOGIN HANDLER (Clean & Secret PINs)
  // ==========================================
  const handleLogin = (selectedRole) => {
    setLoginError('');
    if (selectedRole === 'SPECTATOR') {
      setRole('SPECTATOR');
      return;
    }
    if (selectedRole === 'ADMIN') {
      if (pinInput === state.pins.admin) {
        setRole('ADMIN');
        setPinInput('');
      } else {
        setLoginError('Invalid Admin PIN! Access Denied.');
      }
      return;
    }
    if (selectedRole === 'AUCTIONEER') {
      if (pinInput === state.pins.auctioneer) {
        setRole('AUCTIONEER');
        setPinInput('');
      } else {
        setLoginError('Invalid Auctioneer PIN! Access Denied.');
      }
      return;
    }
    if (selectedRole === 'TEAM') {
      const team = state.teams.find((t) => t.id === selectedTeamForLogin);
      if (team && pinInput === team.pin) {
        const enteredName = myOwnerName.trim() || team.owners[0] || 'Co-Owner';
        setRole('TEAM');
        setMyTeamId(team.id);
        setMyOwnerName(enteredName);
        // Automatically register co-owner name if not already in list
        if (!team.owners.includes(enteredName)) {
          syncState((prev) => ({
            ...prev,
            teams: prev.teams.map((t) =>
              t.id === team.id ? { ...t, owners: [...t.owners, enteredName] } : t
            )
          }));
        }
        setPinInput('');
      } else {
        setLoginError('Invalid Team PIN! Check with your Admin.');
      }
    }
  };

  // ==========================================
  // AUCTION STAGE ACTIONS
  // ==========================================
  const bringPlayerToStage = (player) => {
    const duration = state.settings.turboMode ? 8 : state.settings.timerDuration;
    playHammerSound(isMuted);
    announceVoice(`Next player, ${player.name}. Base price ${player.basePrice} crore.`, isMuted);
    syncState((prev) => ({
      ...prev,
      auction: {
        ...prev.auction,
        currentPlayerId: player.id,
        currentBid: player.basePrice,
        highestBidder: null,
        timer: duration,
        timerRunning: true,
        skippedTeams: []
      }
    }));
  };

  const placeBid = (teamId) => {
    const team = state.teams.find((t) => t.id === teamId);
    if (!team || !currentPlayer || currentPlayer.status === 'SOLD') return;
    if (state.auction.skippedTeams.includes(teamId)) return;

    const nextBid = state.auction.highestBidder === null
      ? currentPlayer.basePrice
      : Number((state.auction.currentBid + getNextBidIncrement(state.auction.currentBid)).toFixed(2));

    if (team.purse < nextBid) return alert('Insufficient Purse Balance!');

    const teamSquad = state.players.filter((p) => p.soldTo === teamId);
    if (teamSquad.length >= state.settings.maxSquad) return alert('Squad limit reached!');
    if (currentPlayer.overseas && teamSquad.filter((p) => p.overseas).length >= state.settings.maxOverseasSquad) {
      return alert(`Max ${state.settings.maxOverseasSquad} Overseas limit reached!`);
    }

    const duration = state.settings.turboMode ? 8 : state.settings.timerDuration;
    syncState((prev) => ({
      ...prev,
      auction: {
        ...prev.auction,
        currentBid: nextBid,
        highestBidder: teamId,
        timer: duration,
        timerRunning: true
      }
    }));
  };

  const skipPlayerForTeam = (teamId) => {
    if (state.auction.skippedTeams.includes(teamId)) return;
    const updatedSkipped = [...state.auction.skippedTeams, teamId];
    const activeTeamsCount = state.teams.length;

    if (updatedSkipped.length >= activeTeamsCount && !state.auction.highestBidder) {
      markUnsold(updatedSkipped);
      return;
    }
    if (updatedSkipped.length >= activeTeamsCount - 1 && state.auction.highestBidder && !updatedSkipped.includes(state.auction.highestBidder)) {
      markSold(updatedSkipped);
      return;
    }

    syncState((prev) => ({
      ...prev,
      auction: { ...prev.auction, skippedTeams: updatedSkipped }
    }));
  };

  const markSold = (overrideSkipped = null) => {
    if (!currentPlayer || !state.auction.highestBidder) return;
    const buyer = state.teams.find((t) => t.id === state.auction.highestBidder);
    const finalPrice = state.auction.currentBid;

    playHammerSound(isMuted);
    announceVoice(`Sold! ${currentPlayer.name} to ${buyer.name} for ${finalPrice} crore.`, isMuted);

    syncState((prev) => {
      const snapshot = {
        teams: prev.teams,
        players: prev.players,
        auction: { ...prev.auction, undoSnapshot: null }
      };
      const updatedTeams = prev.teams.map((t) =>
        t.id === buyer.id ? { ...t, purse: Number((t.purse - finalPrice).toFixed(2)) } : t
      );
      const updatedPlayers = prev.players.map((p) =>
        p.id === currentPlayer.id ? { ...p, status: 'SOLD', soldTo: buyer.id, soldPrice: finalPrice } : p
      );
      const deal = {
        id: Date.now(),
        playerName: currentPlayer.name,
        teamShort: buyer.short,
        teamColor: buyer.color,
        price: finalPrice,
        status: 'SOLD'
      };
      return {
        ...prev,
        teams: updatedTeams,
        players: updatedPlayers,
        auction: {
          ...prev.auction,
          timerRunning: false,
          skippedTeams: overrideSkipped || prev.auction.skippedTeams,
          lastDeals: [deal, ...prev.auction.lastDeals].slice(0, 5),
          undoSnapshot: snapshot
        }
      };
    });
  };

  const markUnsold = (overrideSkipped = null) => {
    if (!currentPlayer) return;
    playHammerSound(isMuted);
    announceVoice(`${currentPlayer.name} remains unsold.`, isMuted);

    syncState((prev) => {
      const snapshot = {
        teams: prev.teams,
        players: prev.players,
        auction: { ...prev.auction, undoSnapshot: null }
      };
      const updatedPlayers = prev.players.map((p) =>
        p.id === currentPlayer.id ? { ...p, status: 'UNSOLD', soldTo: null, soldPrice: 0 } : p
      );
      const deal = {
        id: Date.now(),
        playerName: currentPlayer.name,
        teamShort: 'UNSOLD',
        teamColor: '#EF4444',
        price: currentPlayer.basePrice,
        status: 'UNSOLD'
      };
      return {
        ...prev,
        players: updatedPlayers,
        auction: {
          ...prev.auction,
          timerRunning: false,
          skippedTeams: overrideSkipped || prev.auction.skippedTeams,
          lastDeals: [deal, ...prev.auction.lastDeals].slice(0, 5),
          undoSnapshot: snapshot
        }
      };
    });
  };

  const undoLastAction = () => {
    if (!state.auction.undoSnapshot) return;
    syncState((prev) => ({
      ...prev,
      teams: prev.auction.undoSnapshot.teams,
      players: prev.auction.undoSnapshot.players,
      auction: { ...prev.auction.undoSnapshot.auction, undoSnapshot: null }
    }));
  };

  // ==========================================
  // ADMIN: ADD PLAYER & CSV IMPORT
  // ==========================================
  const handleAddSinglePlayer = (e) => {
    e.preventDefault();
    if (!newPName.trim()) return;
    const ctry = (newPCountry || 'IND').toUpperCase().trim();
    const playerObj = {
      id: `pl_${Date.now()}`,
      name: newPName.trim(),
      role: newPRole,
      country: ctry,
      overseas: ctry !== 'IND' && ctry !== 'INDIA',
      basePrice: Number(newPBase) || 0.5,
      rating: Number(newPRating) || 4,
      set: newPSet.trim() || 'Custom Set',
      status: 'UPCOMING',
      soldTo: null,
      soldPrice: 0,
      nominatedBy: []
    };
    syncState((prev) => ({ ...prev, players: [...prev.players, playerObj] }));
    setNewPName('');
    alert(`${playerObj.name} added to Auction Pool!`);
  };

  const handleCSVUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result;
      if (typeof text !== 'string') return;
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      const newPlayers = [];
      lines.forEach((line, idx) => {
        if (idx === 0 && line.toLowerCase().includes('name')) return;
        const [name, roleStr, country, baseStr, ratingStr, setStr] = line.split(',').map((s) => s?.trim());
        if (!name) return;
        const ctry = (country || 'IND').toUpperCase();
        newPlayers.push({
          id: `imp_${Date.now()}_${idx}`,
          name,
          role: ['BAT', 'BOWL', 'AR', 'WK'].includes(roleStr?.toUpperCase()) ? roleStr.toUpperCase() : 'BAT',
          country: ctry,
          overseas: ctry !== 'IND' && ctry !== 'INDIA',
          basePrice: parseFloat(baseStr) || 0.5,
          rating: Math.min(5, Math.max(1, parseInt(ratingStr) || 4)),
          set: setStr || 'Imported Set',
          status: 'UPCOMING',
          soldTo: null,
          soldPrice: 0,
          nominatedBy: []
        });
      });
      if (newPlayers.length > 0) {
        syncState((prev) => ({ ...prev, players: [...prev.players, ...newPlayers] }));
        alert(`${newPlayers.length} Players Imported Successfully!`);
      }
    };
    reader.readAsText(file);
  };

  // ==========================================
  // ADMIN: ADD NEW FRANCHISE TEAM
  // ==========================================
  const handleAddTeam = (e) => {
    e.preventDefault();
    if (!newTeamName.trim() || !newTeamShort.trim()) return;
    const ownersArr = newTeamOwners.split(',').map((o) => o.trim()).filter(Boolean);
    const teamObj = {
      id: `tm_${Date.now()}`,
      name: newTeamName.trim(),
      short: newTeamShort.trim().toUpperCase(),
      color: newTeamColor,
      pin: newTeamPin.trim() || '1234',
      owners: ownersArr.length ? ownersArr : ['Owner'],
      primaryOwner: ownersArr[0] || 'Owner',
      purse: state.settings.maxPurse,
      logo: newTeamLogo || '🏏'
    };
    syncState((prev) => ({ ...prev, teams: [...prev.teams, teamObj] }));
    setNewTeamName('');
    setNewTeamShort('');
    alert(`${teamObj.name} (${teamObj.short}) Added!`);
  };

  // ==========================================
  // SPIN THE WHEEL ALLOCATOR (SUPPORTS CO-OWNERS)
  // ==========================================
  const runSpinWheel = () => {
    const names = wheelNames.split(',').map((n) => n.trim()).filter(Boolean);
    if (names.length === 0 || state.teams.length === 0) return;
    setSpinning(true);
    setTimeout(() => {
      const shuffled = [...names].sort(() => Math.random() - 0.5);
      // Group participants evenly across all active teams (supports 1, 2, or 3+ Co-Owners per team)
      const buckets = state.teams.map(() => []);
      shuffled.forEach((person, idx) => {
        buckets[idx % state.teams.length].push(person);
      });

      const updatedTeams = state.teams.map((t, i) => {
        const assignedList = buckets[i].length > 0 ? buckets[i] : t.owners;
        return {
          ...t,
          owners: assignedList,
          primaryOwner: assignedList[0]
        };
      });

      syncState((prev) => ({ ...prev, teams: updatedTeams }));
      setWheelResult(updatedTeams);
      setSpinning(false);
    }, 1500);
  };

  // ==========================================
  // TRADE EXECUTION ENGINE
  // ==========================================
  const executeTrade = () => {
    if (tradeFromTeam === tradeToTeam) return alert('Select two different teams!');
    const teamA = state.teams.find((t) => t.id === tradeFromTeam);
    const teamB = state.teams.find((t) => t.id === tradeToTeam);
    const pOut = state.players.find((p) => p.id === tradePlayerOut);
    const pIn = state.players.find((p) => p.id === tradePlayerIn);
    const cash = Number(tradeCashAmount) || 0;

    if (tradeType === 'ALL_CASH' && !pOut) return alert('Select a player to trade!');
    if (tradeType === 'PLAYER_SWAP' && (!pOut || !pIn)) return alert('Select both players to swap!');
    if (tradeType === 'PLAYER_CASH' && (!pOut || !pIn)) return alert('Select both players for Player + Cash deal!');

    let purseChangeA = 0;
    let purseChangeB = 0;
    let summary = '';

    if (tradeType === 'ALL_CASH') {
      if (teamB.purse < cash) return alert(`${teamB.short} does not have ₹${cash} Cr!`);
      purseChangeA = +cash;
      purseChangeB = -cash;
      summary = `${teamA.short} traded ${pOut.name} to ${teamB.short} for ₹${cash} Cr`;
    } else if (tradeType === 'PLAYER_SWAP') {
      summary = `${teamA.short} swapped ${pOut.name} ⇄ ${pIn.name} with ${teamB.short}`;
    } else {
      if (teamA.purse < cash) return alert(`${teamA.short} lacks ₹${cash} Cr balance!`);
      purseChangeA = -cash;
      purseChangeB = +cash;
      summary = `${teamA.short} traded ${pOut.name} + ₹${cash} Cr ⇄ ${pIn.name} (${teamB.short})`;
    }

    syncState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => {
        if (t.id === teamA.id) return { ...t, purse: Number((t.purse + purseChangeA).toFixed(2)) };
        if (t.id === teamB.id) return { ...t, purse: Number((t.purse + purseChangeB).toFixed(2)) };
        return t;
      }),
      players: prev.players.map((p) => {
        if (pOut && p.id === pOut.id) return { ...p, soldTo: teamB.id, soldPrice: tradeType === 'ALL_CASH' ? cash : p.soldPrice };
        if (pIn && p.id === pIn.id) return { ...p, soldTo: teamA.id };
        return p;
      }),
      trades: [{ id: Date.now(), summary, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, ...prev.trades]
    }));
    alert('Trade Completed & Purses Updated!');
  };

  // ==========================================
  // CHAT & INVITE HELPERS
  // ==========================================
  const sendChatMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || role === 'SPECTATOR') return;
    const senderLabel = role === 'TEAM' ? `${myOwnerName} (${myTeam?.short})` : role;
    const msg = {
      id: Date.now().toString(),
      channel: chatTab === 'TEAM' ? `TEAM_${myTeamId}` : 'ALL',
      sender: senderLabel,
      teamId: myTeamId || role,
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    syncState((prev) => ({ ...prev, chat: [...prev.chat, msg] }));
    setChatInput('');
  };

  const copyInviteAndPins = () => {
    const url = window.location.href;
    const lines = [
      `🏆 *${state.branding.eventTitle}*`,
      `🔗 Join Live Link: ${url}`,
      `🎙️ Auctioneer PIN: ${state.pins.auctioneer}`,
      ...state.teams.map((t) => `${t.logo} ${t.short} (${t.owners.join(', ')}): PIN *${t.pin}*`)
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2500);
  };

  const RoleBadge = ({ r }) => {
    const map = {
      BAT: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
      BOWL: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      AR: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      WK: 'bg-teal-500/20 text-teal-300 border-teal-500/40'
    };
    return (
      <span className={`px-2 py-0.5 text-[11px] font-bold rounded border ${map[r] || map.BAT}`}>
        {r}
      </span>
    );
  };

  // ==========================================
  // ENTRY / ROLE GATEWAY SCREEN (PINs Hidden)
  // ==========================================
  if (!role) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex flex-col justify-between p-4">
        <header className="max-w-4xl w-full mx-auto text-center py-6 px-4 rounded-2xl bg-gradient-to-r from-slate-900 via-[#131C31] to-slate-900 border border-amber-500/30 shadow-xl">
          <div className="text-4xl mb-2">{state.branding.eventLogo}</div>
          <h1 className="text-2xl md:text-4xl font-black tracking-wider bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
            {state.branding.eventTitle}
          </h1>
          <p className="text-xs md:text-sm text-slate-400 tracking-widest uppercase mt-1">{state.branding.subtitle}</p>
        </header>

        <main className="max-w-4xl w-full mx-auto my-8 grid md:grid-cols-2 gap-6">
          {/* Team Owner Login */}
          <div className="p-6 rounded-2xl bg-slate-900/80 backdrop-blur border border-amber-500/30 shadow-lg">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-lg mb-4">
              <Trophy className="w-5 h-5" /> Franchise Team Owner
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400">Select Your Franchise</label>
                <select
                  value={selectedTeamForLogin}
                  onChange={(e) => setSelectedTeamForLogin(e.target.value)}
                  className="w-full mt-1 p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white"
                >
                  {state.teams.map((t) => (
                    <option key={t.id} value={t.id}>{t.logo} {t.name} ({t.short})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Your Name (Co-Owner Tag)</label>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={myOwnerName}
                  onChange={(e) => setMyOwnerName(e.target.value)}
                  className="w-full mt-1 p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">4-Digit Team PIN</label>
                <input
                  type="password"
                  maxLength={6}
                  placeholder="••••"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full mt-1 p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white tracking-widest"
                />
              </div>
              <button
                onClick={() => handleLogin('TEAM')}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black hover:opacity-95 transition"
              >
                ENTER TEAM WAR ROOM
              </button>
            </div>
          </div>

          {/* Admin, Auctioneer & Spectator */}
          <div className="p-6 rounded-2xl bg-slate-900/80 backdrop-blur border border-slate-700/70 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2 text-sky-400 font-bold text-lg mb-3">
                <Shield className="w-5 h-5" /> Control Room & Live Gallery
              </div>
              <p className="text-xs text-slate-400 mb-3">
                Enter your secret Control PIN to access Admin or Auctioneer stage, or watch live as a Spectator.
              </p>
              <input
                type="password"
                maxLength={6}
                placeholder="Enter Secret Control PIN"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white mb-3 tracking-widest"
              />
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleLogin('ADMIN')}
                  className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-bold text-sm"
                >
                  Admin Panel
                </button>
                <button
                  onClick={() => handleLogin('AUCTIONEER')}
                  className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-500/40 text-sky-300 font-bold text-sm"
                >
                  Auctioneer Stage
                </button>
              </div>
            </div>

            {loginError && (
              <div className="p-2.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 text-xs text-center">
                {loginError}
              </div>
            )}

            <button
              onClick={() => handleLogin('SPECTATOR')}
              className="w-full py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold flex items-center justify-center gap-2"
            >
              <Eye className="w-4 h-4" /> Watch Live as Spectator (No PIN)
            </button>
          </div>
        </main>

        <footer className="max-w-4xl w-full mx-auto text-center py-4 px-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400">
          <div className="font-semibold text-slate-300">{state.branding.hostedBy}</div>
          <div className="mt-0.5">{state.branding.contactInfo}</div>
        </footer>
      </div>
    );
  }

  // ==========================================
  // AUTHENTICATED MAIN ARENA
  // ==========================================
  const isPrimaryBidder = role === 'TEAM' && myTeam?.primaryOwner === myOwnerName;
  const highestTeam = state.teams.find((t) => t.id === state.auction.highestBidder);
  const nextBidAmount = state.auction.highestBidder === null
    ? currentPlayer?.basePrice || 0
    : Number(((state.auction.currentBid || 0) + getNextBidIncrement(state.auction.currentBid || 0)).toFixed(2));

  const soldPlayers = state.players.filter((p) => p.status === 'SOLD');
  const marqueeBuy = [...soldPlayers].sort((a, b) => b.soldPrice - a.soldPrice)[0];
  const smartSteal = [...soldPlayers].filter((p) => p.rating >= 4).sort((a, b) => a.soldPrice - b.soldPrice)[0];
  const purseSaver = [...state.teams].sort((a, b) => b.purse - a.purse)[0];

  return (
    <div className="min-h-screen bg-[#0B1120] text-white flex flex-col justify-between pb-16 md:pb-6">
      <header className="sticky top-0 z-30 bg-[#0B1120]/95 backdrop-blur border-b border-amber-500/25 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{state.branding.eventLogo}</span>
            <div>
              <h1 className="text-sm md:text-lg font-black tracking-wide bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">
                {state.branding.eventTitle}
              </h1>
              {!compactView && <p className="text-[11px] text-slate-400">{state.branding.subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-800 border border-slate-700 text-amber-300">
              {role === 'TEAM' ? `${myTeam?.logo} ${myTeam?.short} (${myOwnerName})` : role}
            </span>
            <button onClick={() => setLocalMute(!localMute)} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300">
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
            <button onClick={() => setCompactView(!compactView)} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300">
              {compactView ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
            </button>
            <button onClick={() => setRole(null)} className="px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-300 text-xs font-bold">
              Exit
            </button>
          </div>
        </div>

        <nav className="max-w-7xl mx-auto flex gap-1.5 overflow-x-auto pt-2.5 mt-2 border-t border-slate-800/80 text-xs font-bold">
          {[
            { id: 'STAGE', label: '🔨 Live Stage' },
            { id: 'SQUADS', label: '📋 Squads & XI' },
            { id: 'TRADE', label: '🔄 Trade & Wheel' },
            { id: 'AWARDS', label: '🏆 Awards & H2H' },
            ...(role === 'ADMIN' ? [{ id: 'ADMIN', label: '⚙️ Admin Controls' }] : [])
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg whitespace-nowrap transition ${
                activeTab === tab.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      {/* STRATEGIC TIMEOUT BANNER */}
      {state.settings.timeoutActive && (
        <div className="bg-amber-500/25 border-b border-amber-500 text-amber-200 px-4 py-3 text-center font-bold flex items-center justify-center gap-2">
          <Pause className="w-5 h-5 animate-pulse" /> {state.settings.timeoutReason} — Bidding Paused by Admin
        </div>
      )}

      <main className="max-w-7xl w-full mx-auto p-4 flex-1">
        {/* ==========================================
            TAB 1: LIVE AUCTION STAGE
           ========================================== */}
        {activeTab === 'STAGE' && (
          <div className="space-y-4">
            <div className="px-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-bold text-amber-400">
                {currentPlayer?.set || 'Auction Pool'} • {setDoneCount}/{currentSetPlayers.length} Done
              </div>
              <div className="flex gap-3">
                <span className="text-emerald-400 font-semibold">Sold: {setSoldCount}</span>
                <span className="text-red-400 font-semibold">Unsold: {setUnsoldCount}</span>
                {state.settings.turboMode && (
                  <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">⚡ TURBO MODE</span>
                )}
              </div>
            </div>

            {state.auction.lastDeals.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {state.auction.lastDeals.map((d) => (
                  <div key={d.id} className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs whitespace-nowrap flex items-center gap-2">
                    <span className="font-bold text-slate-200">{d.playerName}</span>
                    <span style={{ color: d.teamColor }} className="font-black">
                      {d.status === 'SOLD' ? `${d.teamShort} ₹${d.price}Cr` : 'UNSOLD'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 space-y-4">
                {currentPlayer && (
                  <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-[#121C33] to-slate-900 border border-amber-500/40 shadow-2xl">
                    <div className="flex flex-wrap justify-between items-start gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-20 rounded-2xl bg-slate-800 border border-amber-500/30 flex items-center justify-center text-3xl font-black">
                          {currentPlayer.name.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <RoleBadge r={currentPlayer.role} />
                            {currentPlayer.overseas && (
                              <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-sky-500/20 text-sky-300 border border-sky-500/40">
                                ✈️ OVERSEAS ({currentPlayer.country})
                              </span>
                            )}
                            <span className="text-amber-400 text-xs">{'⭐'.repeat(currentPlayer.rating)}</span>
                          </div>
                          <h2 className="text-2xl md:text-3xl font-black mt-1">{currentPlayer.name}</h2>
                          <p className="text-xs text-slate-400">Base Price: ₹{currentPlayer.basePrice} Cr</p>
                        </div>
                      </div>

                      <div className={`px-4 py-2 rounded-2xl border text-center min-w-[84px] ${
                        state.auction.timer <= 5
                          ? 'bg-red-500/20 border-red-500 text-red-400 animate-pulse'
                          : 'bg-slate-950/70 border-slate-700 text-amber-400'
                      }`}>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">Timer</div>
                        <div className="text-3xl font-black">{String(state.auction.timer).padStart(2, '0')}s</div>
                      </div>
                    </div>

                    <div className="mt-6 p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-400 uppercase">Current Bid</div>
                        <div className="text-3xl md:text-4xl font-black text-amber-400">
                          ₹ {state.auction.currentBid.toFixed(2)} Cr
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-400 uppercase">Highest Bidder</div>
                        {highestTeam ? (
                          <div className="text-xl font-black flex items-center gap-2 justify-end" style={{ color: highestTeam.color }}>
                            <span>{highestTeam.logo}</span> {highestTeam.name}
                          </div>
                        ) : (
                          <div className="text-sm text-slate-500 font-semibold">No Bids Yet</div>
                        )}
                      </div>
                    </div>

                    {role === 'TEAM' && myTeam && (
                      <div className="mt-5 p-4 rounded-xl bg-slate-900/90 border border-slate-700/80 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">
                            Active Bidder: <strong className="text-amber-300">{myTeam.primaryOwner}</strong>
                          </span>
                          {!isPrimaryBidder && (
                            <button
                              onClick={() => syncState((prev) => ({
                                ...prev,
                                teams: prev.teams.map((t) => t.id === myTeam.id ? { ...t, primaryOwner: myOwnerName } : t)
                              }))}
                              className="px-2.5 py-1 rounded bg-sky-500/20 text-sky-300 font-bold"
                            >
                              Take Bidder Baton
                            </button>
                          )}
                        </div>

                        {isPrimaryBidder ? (
                          <div className="grid grid-cols-3 gap-3">
                            <button
                              disabled={state.settings.timeoutActive || state.auction.skippedTeams.includes(myTeam.id) || state.auction.highestBidder === myTeam.id}
                              onClick={() => placeBid(myTeam.id)}
                              className="col-span-2 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-base shadow-lg"
                            >
                              BID ₹{nextBidAmount} Cr
                            </button>
                            <button
                              disabled={state.settings.timeoutActive || state.auction.skippedTeams.includes(myTeam.id)}
                              onClick={() => skipPlayerForTeam(myTeam.id)}
                              className="py-3.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 disabled:opacity-40 border border-red-500/50 text-red-300 font-bold text-sm"
                            >
                              {state.auction.skippedTeams.includes(myTeam.id) ? 'SKIPPED' : 'SKIP'}
                            </button>
                          </div>
                        ) : (
                          <div className="text-center text-xs text-slate-400 py-2">
                            Co-Owner View Mode — Use Team Private Chat to advise {myTeam.primaryOwner}!
                          </div>
                        )}
                      </div>
                    )}

                    {(role === 'AUCTIONEER' || role === 'ADMIN') && (
                      <div className="mt-5 pt-4 border-t border-slate-800">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          <button
                            onClick={() => syncState((p) => ({ ...p, auction: { ...p.auction, timerRunning: !p.auction.timerRunning } }))}
                            className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-xs flex items-center justify-center gap-1"
                          >
                            {state.auction.timerRunning ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Resume</>}
                          </button>
                          <button
                            onClick={() => markSold()}
                            disabled={!state.auction.highestBidder}
                            className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 font-black text-xs"
                          >
                            🔨 SOLD
                          </button>
                          <button
                            onClick={() => markUnsold()}
                            className="py-2.5 rounded-xl bg-red-600 hover:bg-red-500 font-black text-xs"
                          >
                            ❌ UNSOLD
                          </button>
                          {state.auction.undoSnapshot && (
                            <button
                              onClick={undoLastAction}
                              className="py-2.5 rounded-xl bg-amber-500/20 border border-amber-500 text-amber-300 font-bold text-xs flex items-center justify-center gap-1"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Undo
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Team Purse Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                  {state.teams.map((t) => {
                    const squad = state.players.filter((p) => p.soldTo === t.id);
                    const osCount = squad.filter((p) => p.overseas).length;
                    const isLowPurse = t.purse < 5;
                    const isSkipped = state.auction.skippedTeams.includes(t.id);
                    return (
                      <div
                        key={t.id}
                        style={{ borderTopColor: t.color }}
                        className={`p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 border-t-4 ${isLowPurse ? 'ring-1 ring-red-500/60' : ''}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-black text-xs">{t.logo} {t.short}</span>
                          {isSkipped && <span className="text-[10px] text-red-400">⏭️</span>}
                        </div>
                        <div className={`text-base font-black mt-1 ${isLowPurse ? 'text-red-400' : 'text-amber-400'}`}>
                          ₹{t.purse.toFixed(2)}Cr
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                          <span>Sq: {squad.length}/{state.settings.maxSquad}</span>
                          <span>✈️ {osCount}/{state.settings.maxOverseasSquad}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-1" title={t.owners.join(', ')}>
                          👤 {t.owners.join(', ')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: PLAYER POOL SEARCH & INTERNAL CHAT */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search player..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <select
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value)}
                      className="px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs"
                    >
                      <option value="ALL">All Roles</option>
                      <option value="BAT">BAT</option>
                      <option value="BOWL">BOWL</option>
                      <option value="AR">AR</option>
                      <option value="WK">WK</option>
                      <option value="UNSOLD">Unsold</option>
                    </select>
                  </div>

                  <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                    {state.players
                      .filter((p) => {
                        const matchName = p.name.toLowerCase().includes(searchQuery.toLowerCase());
                        const matchRole = roleFilter === 'ALL' ? true : roleFilter === 'UNSOLD' ? p.status === 'UNSOLD' : p.role === roleFilter;
                        return matchName && matchRole;
                      })
                      .map((p) => (
                        <div key={p.id} className="p-2.5 rounded-xl bg-slate-800/70 flex items-center justify-between gap-2 text-xs">
                          <div>
                            <div className="font-bold flex items-center gap-1.5">
                              <span>{p.name}</span>
                              {p.overseas && <span>✈️</span>}
                              <RoleBadge r={p.role} />
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Base: ₹{p.basePrice}Cr • <span className={p.status === 'SOLD' ? 'text-emerald-400' : p.status === 'UNSOLD' ? 'text-red-400' : 'text-amber-300'}>{p.status}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {p.status === 'UNSOLD' && role === 'TEAM' && (
                              <button
                                onClick={() => syncState((prev) => ({
                                  ...prev,
                                  players: prev.players.map((pl) =>
                                    pl.id === p.id && !(pl.nominatedBy || []).includes(myTeamId)
                                      ? { ...pl, nominatedBy: [...(pl.nominatedBy || []), myTeamId] }
                                      : pl
                                  )
                                }))}
                                className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold"
                              >
                                ⭐ Nominate ({(p.nominatedBy || []).length})
                              </button>
                            )}
                            {(role === 'AUCTIONEER' || role === 'ADMIN') && (
                              <button
                                onClick={() => bringPlayerToStage(p)}
                                className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold"
                              >
                                Bring
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                {role !== 'SPECTATOR' && (
                  <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col h-72">
                    <div className="flex gap-2 mb-2">
                      <button
                        onClick={() => setChatTab('ALL')}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${chatTab === 'ALL' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                      >
                        🏟️ Auction Room Chat
                      </button>
                      {role === 'TEAM' && (
                        <button
                          onClick={() => setChatTab('TEAM')}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${chatTab === 'TEAM' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                        >
                          🔒 {myTeam?.short} Private
                        </button>
                      )}
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
                      {state.chat
                        .filter((m) => (chatTab === 'ALL' ? m.channel === 'ALL' : m.channel === `TEAM_${myTeamId}`))
                        .map((m) => (
                          <div key={m.id} className="p-2 rounded-lg bg-slate-800/80">
                            <div className="flex justify-between text-[10px] text-slate-400">
                              <span className="font-bold text-amber-300">{m.sender}</span>
                              <span>{m.time}</span>
                            </div>
                            <div className="mt-0.5 text-slate-200">{m.text}</div>
                          </div>
                        ))}
                    </div>

                    <form onSubmit={sendChatMessage} className="mt-2 flex gap-2">
                      <input
                        type="text"
                        placeholder={chatTab === 'TEAM' ? 'Private message to co-owners...' : 'Message auction room...'}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                      />
                      <button type="submit" className="p-2 rounded-xl bg-amber-500 text-slate-950">
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            TAB 2: SQUADS & PLAYING XI + IMPACT SUBS
           ========================================== */}
        {activeTab === 'SQUADS' && (
          <div className="space-y-6">
            {role === 'TEAM' && myTeam && (
              <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/30 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <h3 className="text-lg font-black text-amber-400">
                    {myTeam.logo} {myTeam.name} — Playing XI & Impact Sub Lock
                  </h3>
                  <div className="text-xs text-slate-400">
                    Playing XI: {selectedXI.length}/11 • Impact Subs: {selectedSubs.length}/5
                  </div>
                </div>

                {(() => {
                  const xiPlayers = state.players.filter((p) => selectedXI.includes(p.id));
                  const xiOverseas = xiPlayers.filter((p) => p.overseas).length;
                  const mainImpact = state.players.find((p) => p.id === selectedSubs[0]);
                  const invalidImpact = xiOverseas === 4 && mainImpact?.overseas;
                  return (
                    <div className={`p-3 rounded-xl text-xs border ${invalidImpact ? 'bg-red-500/20 border-red-500 text-red-200' : 'bg-slate-800/80 border-slate-700 text-slate-300'}`}>
                      <div>Overseas in Playing XI: <strong>{xiOverseas}/{state.settings.maxOverseasXI}</strong></div>
                      <div className="mt-1">
                        Main Impact Player (1st Sub Pick): <strong>{mainImpact ? `${mainImpact.name} ${mainImpact.overseas ? '✈️' : '(IND)'}` : 'Not Selected'}</strong>
                        {invalidImpact && ' — ⚠️ You already have 4 Overseas in XI! Main Impact Player must be Indian.'}
                      </div>
                    </div>
                  );
                })()}

                <div className="grid md:grid-cols-2 gap-4">
                  {['INDIAN SQUAD', 'OVERSEAS SQUAD ✈️'].map((group, gIdx) => {
                    const list = state.players.filter((p) => p.soldTo === myTeam.id && (gIdx === 0 ? !p.overseas : p.overseas));
                    return (
                      <div key={group} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
                        <h4 className="text-xs font-black text-amber-300 mb-3">{group} ({list.length})</h4>
                        <div className="space-y-2">
                          {list.map((p) => {
                            const inXI = selectedXI.includes(p.id);
                            const subIdx = selectedSubs.indexOf(p.id);
                            return (
                              <div key={p.id} className="p-2.5 rounded-lg bg-slate-900 flex items-center justify-between text-xs">
                                <div>
                                  <span className="font-bold">{p.name}</span> <RoleBadge r={p.role} />
                                  <span className="text-slate-400 ml-2">₹{p.soldPrice}Cr</span>
                                </div>
                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() => {
                                      setSelectedSubs(selectedSubs.filter((id) => id !== p.id));
                                      setSelectedXI(inXI ? selectedXI.filter((id) => id !== p.id) : selectedXI.length < 11 ? [...selectedXI, p.id] : selectedXI);
                                    }}
                                    className={`px-2 py-1 rounded font-bold ${inXI ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                                  >
                                    {inXI ? '✓ XI' : '+ XI'}
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedXI(selectedXI.filter((id) => id !== p.id));
                                      setSelectedSubs(subIdx >= 0 ? selectedSubs.filter((id) => id !== p.id) : selectedSubs.length < 5 ? [...selectedSubs, p.id] : selectedSubs);
                                    }}
                                    className={`px-2 py-1 rounded font-bold ${subIdx >= 0 ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                                  >
                                    {subIdx === 0 ? '★ Main Sub' : subIdx > 0 ? `Sub #${subIdx + 1}` : '+ Sub'}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                          {list.length === 0 && <div className="text-xs text-slate-500">No players bought yet.</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() => {
                    const xiPlayers = state.players.filter((p) => selectedXI.includes(p.id));
                    const xiOverseas = xiPlayers.filter((p) => p.overseas).length;
                    const mainImpact = state.players.find((p) => p.id === selectedSubs[0]);
                    if (xiOverseas > 4) return alert('Max 4 Overseas allowed in Playing XI!');
                    if (xiOverseas === 4 && mainImpact?.overseas) return alert('With 4 Overseas in XI, Main Impact Player must be Indian!');
                    syncState((prev) => ({
                      ...prev,
                      submissions: {
                        ...prev.submissions,
                        [myTeam.id]: { xi: selectedXI, subs: selectedSubs, submittedAt: new Date().toLocaleTimeString() }
                      }
                    }));
                    alert('Official Playing XI & Impact Subs Locked & Submitted!');
                  }}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-sm"
                >
                  LOCK & SUBMIT FINAL PLAYING XI
                </button>
              </div>
            )}

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {state.teams.map((t) => {
                const squad = state.players.filter((p) => p.soldTo === t.id);
                return (
                  <div key={t.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                      <div>
                        <div className="font-black" style={{ color: t.color }}>{t.logo} {t.name}</div>
                        <div className="text-[11px] text-slate-400">Owners: {t.owners.join(', ')}</div>
                      </div>
                      <div className="text-xs font-bold text-amber-400">₹{t.purse.toFixed(2)} Cr</div>
                    </div>
                    <div className="mt-3 space-y-1.5 max-h-60 overflow-y-auto text-xs">
                      {squad.map((p) => (
                        <div key={p.id} className="flex justify-between items-center py-1 border-b border-slate-800/50">
                          <span>{p.name} {p.overseas && '✈️'}</span>
                          <span className="text-slate-400">₹{p.soldPrice}Cr</span>
                        </div>
                      ))}
                      {squad.length === 0 && <div className="text-slate-500">No players acquired yet.</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==========================================
            TAB 3: SPIN THE WHEEL & PRE/POST TRADE CENTER
           ========================================== */}
        {activeTab === 'TRADE' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/30 space-y-4">
              <h3 className="text-lg font-black text-amber-400 flex items-center gap-2">
                <Sparkles className="w-5 h-5" /> Spin the Wheel — Team & Co-Owner Allocator
              </h3>
              <p className="text-xs text-slate-400">
                Enter all friend names separated by commas. If you enter 20 names for 10 teams, it automatically pairs 2 Co-Owners per franchise!
              </p>
              <textarea
                rows={3}
                value={wheelNames}
                onChange={(e) => setWheelNames(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
              />
              <button
                onClick={runSpinWheel}
                disabled={spinning}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-sm"
              >
                {spinning ? '🎡 SPINNING WHEEL...' : `🎡 SPIN & ASSIGN TO ${state.teams.length} TEAMS`}
              </button>

              {(wheelResult.length > 0 || state.teams.length > 0) && (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  {state.teams.map((t) => (
                    <div key={t.id} className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                      <span className="font-bold text-amber-300">{t.logo} {t.short}:</span> {t.owners.join(', ')}
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-slate-800">
                <h4 className="text-xs font-black text-slate-300 uppercase mb-2">📅 30-Day League Schedule</h4>
                <div className="space-y-1.5">
                  {state.timeline.map((item) => (
                    <div key={item.id} className="p-2.5 rounded-lg bg-slate-950/70 flex justify-between text-xs">
                      <span className="font-semibold">{item.phase}</span>
                      <span className="text-amber-400">{item.window}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-sky-500/30 space-y-4">
              <h3 className="text-lg font-black text-sky-400 flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5" /> Franchise Trade Desk
              </h3>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { id: 'ALL_CASH', label: 'All-Cash Deal' },
                  { id: 'PLAYER_SWAP', label: 'Player Swap' },
                  { id: 'PLAYER_CASH', label: 'Player + Cash' }
                ].map((tp) => (
                  <button
                    key={tp.id}
                    onClick={() => setTradeType(tp.id)}
                    className={`py-2 rounded-lg font-bold ${tradeType === tp.id ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                  >
                    {tp.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400">Team A (Sending)</label>
                  <select value={tradeFromTeam} onChange={(e) => setTradeFromTeam(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-800 border border-slate-700">
                    {state.teams.map((t) => <option key={t.id} value={t.id}>{t.short} (₹{t.purse}Cr)</option>)}
                  </select>
                  <select value={tradePlayerOut} onChange={(e) => setTradePlayerOut(e.target.value)} className="w-full mt-2 p-2 rounded-lg bg-slate-800 border border-slate-700">
                    <option value="">Select Player Out</option>
                    {state.players.filter((p) => p.soldTo === tradeFromTeam).map((p) => (
                      <option key={p.id} value={p.id}>{p.name} (₹{p.soldPrice}Cr)</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400">Team B (Receiving)</label>
                  <select value={tradeToTeam} onChange={(e) => setTradeToTeam(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-800 border border-slate-700">
                    {state.teams.map((t) => <option key={t.id} value={t.id}>{t.short} (₹{t.purse}Cr)</option>)}
                  </select>
                  {tradeType !== 'ALL_CASH' && (
                    <select value={tradePlayerIn} onChange={(e) => setTradePlayerIn(e.target.value)} className="w-full mt-2 p-2 rounded-lg bg-slate-800 border border-slate-700">
                      <option value="">Select Player In</option>
                      {state.players.filter((p) => p.soldTo === tradeToTeam).map((p) => (
                        <option key={p.id} value={p.id}>{p.name} (₹{p.soldPrice}Cr)</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {tradeType !== 'PLAYER_SWAP' && (
                <div className="text-xs">
                  <label className="text-slate-400">Cash Component (₹ Crore)</label>
                  <input type="number" step="0.5" value={tradeCashAmount} onChange={(e) => setTradeCashAmount(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-800 border border-slate-700" />
                </div>
              )}

              <button onClick={executeTrade} className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm">
                EXECUTE OFFICIAL TRADE
              </button>

              {state.trades.length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-1.5 max-h-40 overflow-y-auto text-xs">
                  {state.trades.map((tr) => (
                    <div key={tr.id} className="p-2 rounded bg-slate-950/70 text-slate-300">
                      🔄 {tr.summary} <span className="text-slate-500">({tr.time})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==========================================
            TAB 4: GAMIFICATION AWARDS & HEAD-TO-HEAD
           ========================================== */}
        {activeTab === 'AWARDS' && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/20 to-slate-900 border border-amber-500/40">
                <div className="text-xs font-bold text-amber-300 uppercase">👑 Marquee Master</div>
                <div className="text-xl font-black mt-1">{marqueeBuy ? marqueeBuy.name : 'Pending'}</div>
                <div className="text-xs text-slate-400 mt-1">{marqueeBuy ? `Highest Bid: ₹${marqueeBuy.soldPrice} Cr` : 'Complete auction to unlock'}</div>
              </div>
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-slate-900 border border-emerald-500/40">
                <div className="text-xs font-bold text-emerald-300 uppercase">💎 Smart Steal of the Auction</div>
                <div className="text-xl font-black mt-1">{smartSteal ? smartSteal.name : 'Pending'}</div>
                <div className="text-xs text-slate-400 mt-1">{smartSteal ? `4+ Star Player at ₹${smartSteal.soldPrice} Cr` : 'Complete auction to unlock'}</div>
              </div>
              <div className="p-5 rounded-2xl bg-gradient-to-br from-sky-500/20 to-slate-900 border border-sky-500/40">
                <div className="text-xs font-bold text-sky-300 uppercase">💰 Purse Strategist</div>
                <div className="text-xl font-black mt-1">{purseSaver?.name}</div>
                <div className="text-xs text-slate-400 mt-1">Remaining Purse: ₹{purseSaver?.purse.toFixed(2)} Cr</div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
              <h3 className="text-base font-black text-amber-400 mb-3">📊 Head-to-Head Franchise Comparison</h3>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2">Franchise</th>
                    <th>Owners / Co-Owners</th>
                    <th>Squad</th>
                    <th>Overseas ✈️</th>
                    <th>Avg Star</th>
                    <th>Purse Left</th>
                  </tr>
                </thead>
                <tbody>
                  {state.teams.map((t) => {
                    const sq = state.players.filter((p) => p.soldTo === t.id);
                    const avgStar = sq.length ? (sq.reduce((acc, p) => acc + p.rating, 0) / sq.length).toFixed(1) : '0.0';
                    return (
                      <tr key={t.id} className="border-b border-slate-800/60">
                        <td className="py-2.5 font-bold">{t.logo} {t.name}</td>
                        <td>{t.owners.join(', ')}</td>
                        <td>{sq.length}</td>
                        <td>{sq.filter((p) => p.overseas).length}</td>
                        <td>⭐ {avgStar}</td>
                        <td className="font-bold text-amber-400">₹{t.purse.toFixed(2)} Cr</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==========================================
            TAB 5: COMPLETE ADMIN CONTROL PANEL
           ========================================== */}
        {activeTab === 'ADMIN' && role === 'ADMIN' && (
          <div className="space-y-6 text-xs">
            {/* ROW 1: SECRET PINS & STRATEGIC TIMEOUT */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Secret PIN Management */}
              <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/30 space-y-3">
                <h3 className="text-base font-black text-amber-400 flex items-center gap-2">
                  <KeyRound className="w-4 h-4" /> Secret Security PINs (Admin & Auctioneer)
                </h3>
                <p className="text-slate-400">Change default PINs anytime. These are completely hidden on the Login screen.</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400">Admin Secret PIN</label>
                    <input
                      type="text"
                      value={state.pins.admin}
                      onChange={(e) => syncState((p) => ({ ...p, pins: { ...p.pins, admin: e.target.value } }))}
                      className="w-full mt-1 p-2 rounded-lg bg-slate-800 border border-slate-700 font-bold text-amber-300"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Auctioneer Secret PIN</label>
                    <input
                      type="text"
                      value={state.pins.auctioneer}
                      onChange={(e) => syncState((p) => ({ ...p, pins: { ...p.pins, auctioneer: e.target.value } }))}
                      className="w-full mt-1 p-2 rounded-lg bg-slate-800 border border-slate-700 font-bold text-sky-300"
                    />
                  </div>
                </div>
              </div>

              {/* Strategic Timeout & Quick Actions */}
              <div className="p-5 rounded-2xl bg-slate-900 border border-sky-500/30 space-y-3">
                <h3 className="text-base font-black text-sky-400">⏸️ Strategic Timeout & Live Controls</h3>
                <div>
                  <label className="text-slate-400">Timeout Message / Reason</label>
                  <input
                    type="text"
                    value={state.settings.timeoutReason}
                    onChange={(e) => syncState((p) => ({ ...p, settings: { ...p.settings, timeoutReason: e.target.value } }))}
                    placeholder="e.g., Strategic Timeout — 2 Mins"
                    className="w-full mt-1 p-2 rounded-lg bg-slate-800 border border-slate-700"
                  />
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => syncState((p) => ({ ...p, settings: { ...p.settings, timeoutActive: !p.settings.timeoutActive } }))}
                    className={`px-4 py-2.5 rounded-xl font-black ${
                      state.settings.timeoutActive ? 'bg-emerald-500 text-slate-950' : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {state.settings.timeoutActive ? '▶ End Timeout & Resume' : '⏸ Start Strategic Timeout'}
                  </button>
                  <button
                    onClick={() => syncState((p) => ({ ...p, settings: { ...p.settings, turboMode: !p.settings.turboMode } }))}
                    className={`px-3 py-2.5 rounded-xl font-bold ${state.settings.turboMode ? 'bg-purple-500 text-white' : 'bg-slate-800 text-slate-300'}`}
                  >
                    ⚡ Turbo: {state.settings.turboMode ? 'ON (8s)' : 'OFF (20s)'}
                  </button>
                  <button
                    onClick={() => syncState((p) => ({ ...p, settings: { ...p.settings, globalMute: !p.settings.globalMute } }))}
                    className={`px-3 py-2.5 rounded-xl font-bold ${state.settings.globalMute ? 'bg-red-500 text-white' : 'bg-slate-800 text-slate-300'}`}
                  >
                    {state.settings.globalMute ? '🔇 Muted' : '🔊 Audio ON'}
                  </button>
                </div>
              </div>
            </div>

            {/* ROW 2: MANAGE ALL FRANCHISES, PINs, CO-OWNERS & ADD NEW TEAM */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/30 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h3 className="text-base font-black text-amber-400 flex items-center gap-2">
                  <Users className="w-4 h-4" /> Franchise Teams, Co-Owners & Team PINs ({state.teams.length} Teams)
                </h3>
                <button
                  onClick={copyInviteAndPins}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black flex items-center gap-1.5"
                >
                  <Share2 className="w-4 h-4" /> {copiedInvite ? 'Copied Link & All PINs!' : 'Copy Invite Link & All PINs'}
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2">Logo</th>
                      <th>Team Name</th>
                      <th>Short</th>
                      <th>Owners / Co-Owners (Comma separated)</th>
                      <th>Purse (Cr)</th>
                      <th>Team PIN</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.teams.map((t) => (
                      <tr key={t.id} className="border-b border-slate-800/60">
                        <td className="py-2 pr-2">
                          <input
                            type="text"
                            value={t.logo}
                            onChange={(e) => syncState((p) => ({
                              ...p,
                              teams: p.teams.map((tm) => tm.id === t.id ? { ...tm, logo: e.target.value } : tm)
                            }))}
                            className="w-10 p-1.5 rounded bg-slate-800 text-center"
                          />
                        </td>
                        <td className="pr-2">
                          <input
                            type="text"
                            value={t.name}
                            onChange={(e) => syncState((p) => ({
                              ...p,
                              teams: p.teams.map((tm) => tm.id === t.id ? { ...tm, name: e.target.value } : tm)
                            }))}
                            className="w-full min-w-[140px] p-1.5 rounded bg-slate-800"
                          />
                        </td>
                        <td className="pr-2">
                          <input
                            type="text"
                            value={t.short}
                            onChange={(e) => syncState((p) => ({
                              ...p,
                              teams: p.teams.map((tm) => tm.id === t.id ? { ...tm, short: e.target.value.toUpperCase() } : tm)
                            }))}
                            className="w-16 p-1.5 rounded bg-slate-800 font-bold"
                          />
                        </td>
                        <td className="pr-2">
                          <input
                            type="text"
                            value={t.owners.join(', ')}
                            onChange={(e) => {
                              const arr = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                              syncState((p) => ({
                                ...p,
                                teams: p.teams.map((tm) => tm.id === t.id ? { ...tm, owners: arr.length ? arr : ['Owner'], primaryOwner: arr[0] || 'Owner' } : tm)
                              }));
                            }}
                            className="w-full min-w-[150px] p-1.5 rounded bg-slate-800"
                          />
                        </td>
                        <td className="pr-2">
                          <input
                            type="number"
                            step="0.5"
                            value={t.purse}
                            onChange={(e) => syncState((p) => ({
                              ...p,
                              teams: p.teams.map((tm) => tm.id === t.id ? { ...tm, purse: Number(e.target.value) } : tm)
                            }))}
                            className="w-20 p-1.5 rounded bg-slate-800 text-amber-300 font-bold"
                          />
                        </td>
                        <td className="pr-2">
                          <input
                            type="text"
                            value={t.pin}
                            onChange={(e) => syncState((p) => ({
                              ...p,
                              teams: p.teams.map((tm) => tm.id === t.id ? { ...tm, pin: e.target.value } : tm)
                            }))}
                            className="w-20 p-1.5 rounded bg-slate-800 text-emerald-300 font-bold"
                          />
                        </td>
                        <td>
                          <button
                            onClick={() => {
                              if (state.teams.length <= 2) return alert('Minimum 2 teams required!');
                              if (!window.confirm(`Remove ${t.name}?`)) return;
                              syncState((p) => ({ ...p, teams: p.teams.filter((tm) => tm.id !== t.id) }));
                            }}
                            className="p-1.5 rounded bg-red-500/20 text-red-300 hover:bg-red-500/30"
                            title="Delete Team"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Add New Franchise Form */}
              <form onSubmit={handleAddTeam} className="pt-3 border-t border-slate-800 grid sm:grid-cols-6 gap-2 items-end">
                <div>
                  <label className="text-slate-400">New Team Name</label>
                  <input type="text" placeholder="e.g., Kochi Tuskers" value={newTeamName} onChange={(e) => setNewTeamName(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-800" required />
                </div>
                <div>
                  <label className="text-slate-400">Short Name</label>
                  <input type="text" placeholder="KTK" value={newTeamShort} onChange={(e) => setNewTeamShort(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-800" required />
                </div>
                <div>
                  <label className="text-slate-400">Owners (Comma sep)</label>
                  <input type="text" placeholder="Arun, Bala" value={newTeamOwners} onChange={(e) => setNewTeamOwners(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-800" />
                </div>
                <div>
                  <label className="text-slate-400">Team PIN</label>
                  <input type="text" value={newTeamPin} onChange={(e) => setNewTeamPin(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-800" />
                </div>
                <div>
                  <label className="text-slate-400">Emoji / Color</label>
                  <div className="flex gap-1 mt-1">
                    <input type="text" value={newTeamLogo} onChange={(e) => setNewTeamLogo(e.target.value)} className="w-12 p-2 rounded-lg bg-slate-800 text-center" />
                    <input type="color" value={newTeamColor} onChange={(e) => setNewTeamColor(e.target.value)} className="w-12 h-9 rounded bg-slate-800" />
                  </div>
                </div>
                <button type="submit" className="py-2 px-3 rounded-lg bg-amber-500 text-slate-950 font-black flex items-center justify-center gap-1">
                  <Plus className="w-4 h-4" /> Add Team
                </button>
              </form>
            </div>

            {/* ROW 3: ADD PLAYERS (DIRECT FORM + CSV) & BRANDING */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Direct Add Player + CSV */}
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                <h3 className="text-base font-black text-emerald-400 flex items-center gap-2">
                  <UserPlus className="w-4 h-4" /> Add Players to Auction Pool
                </h3>
                <form onSubmit={handleAddSinglePlayer} className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <input type="text" placeholder="Player Name (e.g. Gokul)" value={newPName} onChange={(e) => setNewPName(e.target.value)} className="col-span-2 p-2 rounded-lg bg-slate-800" required />
                  <select value={newPRole} onChange={(e) => setNewPRole(e.target.value)} className="p-2 rounded-lg bg-slate-800">
                    <option value="BAT">BAT</option>
                    <option value="BOWL">BOWL</option>
                    <option value="AR">AR</option>
                    <option value="WK">WK</option>
                  </select>
                  <input type="text" placeholder="Country (IND/AUS)" value={newPCountry} onChange={(e) => setNewPCountry(e.target.value)} className="p-2 rounded-lg bg-slate-800" />
                  <input type="number" step="0.2" placeholder="Base Price (Cr)" value={newPBase} onChange={(e) => setNewPBase(e.target.value)} className="p-2 rounded-lg bg-slate-800" />
                  <input type="text" placeholder="Set Name" value={newPSet} onChange={(e) => setNewPSet(e.target.value)} className="p-2 rounded-lg bg-slate-800" />
                  <button type="submit" className="col-span-2 sm:col-span-3 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-black">
                    + Add Player to Pool
                  </button>
                </form>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-dashed border-slate-700">
                  <label className="font-bold text-slate-300 flex items-center gap-2 cursor-pointer">
                    <Upload className="w-4 h-4 text-amber-400" /> Bulk Upload Player CSV (Name, Role, Country, BasePrice, Rating, Set)
                    <input type="file" accept=".csv" onChange={handleCSVUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Event Header, Footer & Reset */}
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                <h3 className="text-base font-black text-amber-400">🎨 Event Header, Footer & Reset</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-slate-400">Event Title</label>
                    <input type="text" value={state.branding.eventTitle} onChange={(e) => syncState((p) => ({ ...p, branding: { ...p.branding, eventTitle: e.target.value } }))} className="w-full mt-1 p-2 rounded-lg bg-slate-800" />
                  </div>
                  <div>
                    <label className="text-slate-400">Subtitle</label>
                    <input type="text" value={state.branding.subtitle} onChange={(e) => syncState((p) => ({ ...p, branding: { ...p.branding, subtitle: e.target.value } }))} className="w-full mt-1 p-2 rounded-lg bg-slate-800" />
                  </div>
                  <div>
                    <label className="text-slate-400">Hosted By (Footer)</label>
                    <input type="text" value={state.branding.hostedBy} onChange={(e) => syncState((p) => ({ ...p, branding: { ...p.branding, hostedBy: e.target.value } }))} className="w-full mt-1 p-2 rounded-lg bg-slate-800" />
                  </div>
                  <div>
                    <label className="text-slate-400">Contact / Social (Footer)</label>
                    <input type="text" value={state.branding.contactInfo} onChange={(e) => syncState((p) => ({ ...p, branding: { ...p.branding, contactInfo: e.target.value } }))} className="w-full mt-1 p-2 rounded-lg bg-slate-800" />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => {
                      if (!window.confirm('Reset all team purses & mark all players UPCOMING?')) return;
                      syncState((prev) => ({
                        ...prev,
                        teams: prev.teams.map((t) => ({ ...t, purse: prev.settings.maxPurse })),
                        players: prev.players.map((p) => ({ ...p, status: 'UPCOMING', soldTo: null, soldPrice: 0 })),
                        auction: { ...INITIAL_STATE.auction, currentPlayerId: prev.players[0]?.id || 'p1' },
                        trades: []
                      }));
                    }}
                    className="w-full py-2.5 rounded-xl bg-red-500/20 border border-red-500/50 text-red-300 font-bold"
                  >
                    🔄 Reset / Clear Test Data (Start Fresh Auction)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-7xl w-full mx-auto px-4 pt-4">
        <div className={`rounded-xl bg-slate-900/70 border border-slate-800/80 text-center text-slate-400 ${compactView ? 'py-1.5 text-[11px]' : 'py-3 text-xs'}`}>
          <span className="font-semibold text-slate-300">{state.branding.hostedBy}</span>
          {!compactView && <span className="mx-2">•</span>}
          {!compactView && <span>{state.branding.contactInfo}</span>}
        </div>
      </footer>
    </div>
  );
}
