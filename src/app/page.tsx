"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowRight, AtSign, Bell, ChevronDown, CircleHelp,
  Hash, Laugh, Menu, MessageCircle, MoreHorizontal, Paperclip, Plus, Search,
  Send, Settings2, Smile, Sparkles, Users, X,
} from "lucide-react";

type Message = { id: number; author: string; body: string; createdAt: string };
const rooms = ["general", "random", "ideas", "show-and-tell"];
const colors = ["#c47b5e", "#668c7b", "#7e74aa", "#bc9250", "#6388aa", "#af6c8c"];
const colorFor = (name: string) => colors[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % colors.length];

function dayLabel(date: Date) {
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "今天";
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "昨天";
  return new Intl.DateTimeFormat("zh-TW", { month: "long", day: "numeric" }).format(date);
}

function Avatar({ name, small = false, online = false }: { name: string; small?: boolean; online?: boolean }) {
  return <span className={`avatar ${small ? "avatar-small" : ""}`} style={{ background: colorFor(name) }}>
    {name.slice(0, 1).toUpperCase()}{online && <i className="online-dot" />}
  </span>;
}

export default function Home() {
  const [room, setRoom] = useState("general");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [name, setName] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showMembers, setShowMembers] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [mobileMembers, setMobileMembers] = useState(false);
  const [bottomVisible, setBottomVisible] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastId = useRef(0);

  useEffect(() => {
    const stored = window.localStorage.getItem("huddle-name") || "";
    setName(stored);
    setNameInput(stored);
  }, []);

  const fetchMessages = useCallback(async (initial = false) => {
    if (initial) { setLoading(true); lastId.current = 0; }
    try {
      const response = await fetch(`/api/messages?room=${encodeURIComponent(room)}&after=${initial ? 0 : lastId.current}`, { cache: "no-store" });
      if (!response.ok) throw new Error("無法連線到資料庫");
      const data = await response.json() as { messages: Message[] };
      if (initial) setMessages(data.messages);
      else if (data.messages.length) setMessages((current) => [...current, ...data.messages]);
      if (data.messages.length) lastId.current = Math.max(lastId.current, ...data.messages.map((message) => message.id));
      setError("");
      if (initial) requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "instant" }));
    } catch {
      if (initial) setMessages([]);
      setError("連線中斷，請確認資料庫設定或稍後重試。");
    } finally { if (initial) setLoading(false); }
  }, [room]);

  useEffect(() => {
    void fetchMessages(true);
    const timer = window.setInterval(() => void fetchMessages(), 2500);
    return () => window.clearInterval(timer);
  }, [fetchMessages]);

  useEffect(() => {
    if (bottomVisible) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, bottomVisible]);

  const saveName = (event: FormEvent) => {
    event.preventDefault();
    const clean = nameInput.trim().slice(0, 32);
    if (!clean) return;
    window.localStorage.setItem("huddle-name", clean);
    setName(clean);
  };

  const submitMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || !name) return;
    const text = draft.trim(); setDraft(""); setBottomVisible(true);
    try {
      const response = await fetch("/api/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room, author: name, body: text }),
      });
      if (!response.ok) throw new Error("send failed");
      const data = await response.json() as { message: Message };
      setMessages((current) => current.some((item) => item.id === data.message.id) ? current : [...current, data.message]);
      lastId.current = Math.max(lastId.current, data.message.id);
      setError("");
    } catch { setDraft(text); setError("訊息沒有送出，請檢查連線後再試一次。"); }
  };

  const visibleMessages = searchText.trim()
    ? messages.filter((message) => message.body.toLowerCase().includes(searchText.toLowerCase()) || message.author.toLowerCase().includes(searchText.toLowerCase()))
    : messages;
  const grouped = visibleMessages.reduce<{ day: string; items: Message[] }[]>((groups, message) => {
    const day = dayLabel(new Date(message.createdAt));
    const last = groups[groups.length - 1];
    if (last?.day === day) last.items.push(message); else groups.push({ day, items: [message] });
    return groups;
  }, []);

  return <main className="app-shell">
    <aside className={`sidebar ${mobileSidebar ? "mobile-open" : ""}`}>
      <div className="workspace-switcher">
        <div className="workspace-mark">h<span>·</span></div>
        <div className="workspace-title"><strong>tiny studio</strong><span>我的工作空間</span></div>
        <button className="icon-btn ws-menu" aria-label="工作空間選單"><ChevronDown size={15} /></button>
        <button className="mobile-close icon-btn" onClick={() => setMobileSidebar(false)} aria-label="關閉選單"><X size={19} /></button>
      </div>
      <div className="sidebar-scroll">
        <div className="quick-actions">
          <button className="quick-action" onClick={() => setSearchOpen(!searchOpen)}><Search size={16} />搜尋<span className="shortcut">⌘ K</span></button>
          {searchOpen && <div className="sidebar-search"><input autoFocus placeholder="搜尋訊息…" value={searchText} onChange={(e) => setSearchText(e.target.value)} /><button onClick={() => { setSearchOpen(false); setSearchText(""); }} aria-label="清除搜尋"><X size={14}/></button></div>}
          <button className="quick-action"><MessageCircle size={16} />訊息</button>
          <button className="quick-action"><Bell size={16} />提醒<span className="notification-count">2</span></button>
        </div>
        <div className="sidebar-heading"><span>聊天室</span><button className="tiny-icon" aria-label="新增聊天室"><Plus size={16}/></button></div>
        <nav className="room-list" aria-label="聊天室頻道">
          {rooms.map((item, index) => <button key={item} className={`room-link ${room === item ? "room-active" : ""}`} onClick={() => { setRoom(item); setSearchText(""); setMobileSidebar(false); }}>
            {index === 0 ? <span className="hash-glyph">#</span> : <Hash size={15} />}{item}{item === "random" && <i className="unread-dot" />}
          </button>)}
        </nav>
        <button className="add-channel"><Plus size={15}/>新增聊天室</button>
        <div className="sidebar-heading dm-heading"><span>私人訊息</span><button className="tiny-icon" aria-label="新增訊息"><Plus size={16}/></button></div>
        <div className="dm-list">
          {["Mina", "Ethan", "小鹿", "團隊小幫手"].map((person, i) => <button className="dm-link" key={person}><Avatar name={person} small online={i < 3}/><span>{person}</span>{i === 3 && <span className="bot-label">APP</span>}</button>)}
        </div>
        <div className="sidebar-note"><Sparkles size={14}/><span>讓每個好點子，<br/>都找到下一個人。</span></div>
      </div>
      <button className="profile-card" onClick={() => { setNameInput(name); setName(""); }}>
        <Avatar name={name || "你"} small online/><span className="profile-name"><strong>{name || "設定你的名字"}</strong><small>啟用中</small></span><MoreHorizontal size={18}/>
      </button>
    </aside>

    {mobileSidebar && <button className="mobile-scrim" onClick={() => setMobileSidebar(false)} aria-label="關閉選單"/>}
    <section className="chat-panel">
      <header className="topbar">
        <button className="icon-btn mobile-menu-btn" onClick={() => setMobileSidebar(true)} aria-label="開啟選單"><Menu size={20}/></button>
        <div className="channel-title"><Hash size={19}/><strong>{room}</strong><span className="top-divider"/><span className="channel-description">大家都在的地方</span></div>
        <div className="top-actions">
          <button className="member-stack" onClick={() => { setShowMembers(!showMembers); setMobileMembers(!mobileMembers); }} aria-label="切換成員列表"><span className="stack-avatars"><Avatar name="Mina" small/><Avatar name="Ethan" small/><Avatar name="小鹿" small/></span><span>12</span></button>
          <button className="icon-btn top-search" onClick={() => setSearchOpen(!searchOpen)} aria-label="搜尋"><Search size={18}/></button>
          <span className="top-divider vertical-divider"/>
          <button className="icon-btn" aria-label="說明"><CircleHelp size={18}/></button>
          <button className="icon-btn" aria-label="更多選項"><MoreHorizontal size={19}/></button>
        </div>
      </header>
      {searchOpen && <div className="search-bar"><Search size={16}/><input autoFocus placeholder={`搜尋 #${room} 中的訊息`} value={searchText} onChange={(e) => setSearchText(e.target.value)}/><button onClick={() => {setSearchText(""); setSearchOpen(false);}}><X size={16}/></button></div>}
      <div className="chat-layout">
        <section className="conversation" onScroll={(e) => { const el = e.currentTarget; setBottomVisible(el.scrollHeight - el.scrollTop - el.clientHeight < 100); }}>
          <div className="channel-intro"><div className="intro-hash">#</div><h1>歡迎來到 <span>#{room}</span></h1><p>這是 <strong>#{room}</strong> 聊天室的開始。聊聊最近在忙什麼，或分享一個好點子吧。</p><div className="intro-meta"><span><Users size={14}/>12 位成員</span><i/><span>由 tiny studio 建立</span></div></div>
          <div className="date-divider"><span/>{grouped.length ? <b>{grouped[0].day}</b> : <b>今天</b>}<span/></div>
          <div className="message-list" ref={listRef}>
            {error && <div className="error-banner">{error}<button onClick={() => void fetchMessages(true)}>重試</button></div>}
            {loading && <div className="empty-state"><span className="loading-dots"><i/><i/><i/></span><p>正在打開對話…</p></div>}
            {!loading && !visibleMessages.length && <div className="empty-state"><div className="empty-illustration"><MessageCircle size={24}/><Sparkles size={15}/></div><strong>{searchText ? "沒有找到訊息" : "安靜得剛剛好"}</strong><p>{searchText ? "試試看別的關鍵字。" : "在這裡留下一句話，讓對話開始吧。"}</p></div>}
            {grouped.map((group) => <div className="message-day" key={group.day}>
              {group.day !== grouped[0]?.day && <div className="date-divider"><span/><b>{group.day}</b><span/></div>}
              {group.items.map((message, index) => {
                const previous = group.items[index - 1];
                const compact = previous?.author === message.author && new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() < 300000;
                return <article className={`message ${compact ? "message-compact" : ""}`} key={message.id}>
                  {compact ? <span className="compact-time">{new Intl.DateTimeFormat("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(message.createdAt))}</span> : <Avatar name={message.author}/>}
                  <div className="message-content">{!compact && <div className="message-byline"><strong>{message.author}</strong><time>{new Intl.DateTimeFormat("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(message.createdAt))}</time></div>}<p>{message.body}</p></div>
                </article>;
              })}
            </div>)}
            <div ref={endRef}/>
          </div>
          {!bottomVisible && <button className="jump-bottom" onClick={() => { setBottomVisible(true); endRef.current?.scrollIntoView({behavior:"smooth"}); }}><ArrowDown size={14}/>最新訊息</button>}
          <div className="composer-wrap">
            {!name ? <form className="name-prompt" onSubmit={saveName}><div className="prompt-symbol"><AtSign size={17}/></div><div className="prompt-copy"><strong>先認識一下你</strong><span>設定顯示名稱就能加入聊天。</span></div><input autoComplete="nickname" maxLength={32} placeholder="你的名字" value={nameInput} onChange={(e) => setNameInput(e.target.value)}/><button type="submit" disabled={!nameInput.trim()}>加入聊天 <ArrowRight size={15}/></button></form> : <form className="composer" onSubmit={submitMessage}>
              <div className="composer-tools"><button type="button" aria-label="附加檔案"><Paperclip size={17}/></button></div>
              <textarea aria-label={`傳送訊息至 #${room}`} rows={1} maxLength={2000} placeholder={`傳送訊息至 #${room}`} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void submitMessage(e); } }}/>
              <div className="composer-footer"><span className="composer-hint"><kbd>↵</kbd> 傳送 <span>·</span> <kbd>⇧ ↵</kbd> 換行</span><div className="composer-buttons"><button type="button" className="emoji-btn" aria-label="表情符號"><Smile size={17}/></button><button type="submit" className="send-btn" aria-label="送出訊息" disabled={!draft.trim()}><Send size={15}/></button></div></div>
            </form>}
            <div className="composer-footnote">和善一點，彼此會聊得更好 <Laugh size={13}/></div>
          </div>
        </section>
        {showMembers && <aside className={`members-panel ${mobileMembers ? "members-mobile" : ""}`}>
          <div className="members-heading"><div><strong>成員</strong><span>12</span></div><button onClick={() => {setShowMembers(false); setMobileMembers(false);}} className="icon-btn members-close" aria-label="關閉成員"><X size={16}/></button></div>
          <div className="members-search"><Search size={14}/><input placeholder="找位成員"/></div>
          <div className="members-group-title">工作中 <span>4</span></div>
          {[{name:"Mina",role:"設計師",active:true},{name:"Ethan",role:"前端工程師",active:true},{name:"小鹿",role:"內容企劃",active:true},{name:name || "你",role:"最近在線",active:true}].map((member) => <div className="member-row" key={member.name}><Avatar name={member.name} small online/><span className="member-copy"><strong>{member.name}{member.name === name && <i>你</i>}</strong><small>{member.role}</small></span><MoreHorizontal size={16}/></div>)}
          <button className="invite-button"><Plus size={15}/>邀請成員</button>
          <div className="members-bottom"><span className="active-indicator"/>12 人中有 4 人在線</div>
        </aside>}
      </div>
      <footer className="bottom-bar"><span>tiny studio <b>·</b> 做喜歡的事，和喜歡的人一起。</span><button onClick={() => setMenuOpen(!menuOpen)}><Settings2 size={14}/></button>{menuOpen && <div className="settings-popover"><strong>聊天室設定</strong><button onClick={() => {setShowMembers(!showMembers); setMenuOpen(false);}}>切換成員列表</button><button onClick={() => {setSearchOpen(true); setMenuOpen(false);}}>搜尋訊息</button></div>}</footer>
    </section>
  </main>;
}
