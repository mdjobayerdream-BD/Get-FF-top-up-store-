
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Category, 
  Package, 
  Order, 
  User, 
  SiteSettings, 
  Tag, 
  OrderStatus,
  ChatMessage
} from './types';
import { INITIAL_PACKAGES, INITIAL_SETTINGS, ADMIN_UID } from './constants';
import { getGeminiResponse } from './services/geminiService';

// --- Helper Components ---

// Fix: Use React.FC to properly type components and avoid 'key' prop error in JSX
const Badge: React.FC<{ tag: Tag }> = ({ tag }) => {
  if (!tag) return null;
  const colors = {
    [Tag.HOT]: 'bg-rose-600',
    [Tag.POPULAR]: 'bg-cyan-600',
    [Tag.NEW]: 'bg-emerald-600',
    [Tag.NONE]: ''
  };
  return (
    <span className={`${colors[tag]} text-[10px] font-bold px-2 py-0.5 rounded-full text-white uppercase absolute -top-2 -right-2 z-10 animate-pulse`}>
      {tag}
    </span>
  );
};

// Fix: Use React.FC to properly type components and avoid 'key' prop error in JSX
const PackageCard: React.FC<{ pkg: Package; onBuy: (p: Package) => void; taxRate: number }> = ({ pkg, onBuy, taxRate }) => {
  const total = pkg.price + (pkg.price * taxRate / 100);
  
  return (
    <div className="glass group relative p-4 rounded-2xl transition-all duration-300 hover:neon-border hover:-translate-y-1">
      <Badge tag={pkg.tag} />
      <div className="flex flex-col items-center text-center space-y-3">
        <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center text-cyan-400 group-hover:neon-text-cyan transition-all">
          <i className={`fas ${pkg.category === Category.FREE_FIRE ? 'fa-gem text-2xl' : pkg.category === Category.MEMBERSHIP ? 'fa-id-card text-2xl' : 'fa-box text-2xl'}`}></i>
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-100 group-hover:text-cyan-400">{pkg.name}</h3>
          <p className="text-xs text-slate-400">{pkg.deliveryTime}</p>
        </div>
        <div className="flex flex-col">
          <span className="text-2xl font-bold text-white">৳{pkg.price}</span>
          <span className="text-[10px] text-slate-500">+ ৳{(pkg.price * taxRate / 100).toFixed(1)} tax</span>
        </div>
        <button 
          onClick={() => onBuy(pkg)}
          className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg text-sm font-bold transition-all"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [currentHash, setCurrentHash] = useState(window.location.hash || '#/');
  const [packages, setPackages] = useState<Package[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(INITIAL_SETTINGS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeCategory, setActiveCategory] = useState<Category>(Category.FREE_FIRE);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isLoadingChat, setIsLoadingChat] = useState(false);

  // Persistence
  useEffect(() => {
    const savedPackages = localStorage.getItem('jio_packages');
    const savedSettings = localStorage.getItem('jio_settings');
    const savedOrders = localStorage.getItem('jio_orders');
    const savedUser = localStorage.getItem('jio_user');

    if (savedPackages) setPackages(JSON.parse(savedPackages));
    else setPackages(INITIAL_PACKAGES);

    if (savedSettings) setSettings(JSON.parse(savedSettings));
    if (savedOrders) setOrders(JSON.parse(savedOrders));
    if (savedUser) setCurrentUser(JSON.parse(savedUser));
  }, []);

  useEffect(() => {
    localStorage.setItem('jio_packages', JSON.stringify(packages));
    localStorage.setItem('jio_settings', JSON.stringify(settings));
    localStorage.setItem('jio_orders', JSON.stringify(orders));
    if (currentUser) localStorage.setItem('jio_user', JSON.stringify(currentUser));
  }, [packages, settings, orders, currentUser]);

  useEffect(() => {
    const handleHashChange = () => setCurrentHash(window.location.hash || '#/');
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const isAdmin = currentUser?.uid === ADMIN_UID;

  const navigate = (hash: string) => {
    window.location.hash = hash;
  };

  const filteredPackages = useMemo(() => 
    packages.filter(p => p.category === activeCategory), 
    [packages, activeCategory]
  );

  const handlePlaceOrder = (orderData: Partial<Order>) => {
    const newOrder: Order = {
      id: `ORD-${Date.now()}`,
      userId: currentUser?.id || 'GUEST',
      packageId: selectedPackage?.id || '',
      packageName: selectedPackage?.name || '',
      amount: selectedPackage?.price || 0,
      totalPayable: (selectedPackage?.price || 0) * (1 + settings.taxRate / 100),
      playerUid: orderData.playerUid,
      playerName: orderData.playerName,
      status: OrderStatus.PENDING,
      timestamp: Date.now(),
      senderNumber: orderData.senderNumber || '',
      transactionId: orderData.transactionId || '',
      paymentMethod: orderData.paymentMethod || 'bKash',
    };
    setOrders([newOrder, ...orders]);
    setIsCheckoutOpen(false);
    setSelectedPackage(null);
    alert('Order placed successfully! Please wait for delivery.');
    navigate('#/orders');
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: chatInput, timestamp: Date.now() };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsLoadingChat(true);

    const response = await getGeminiResponse(chatInput);
    const assistantMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'assistant', content: response, timestamp: Date.now() };
    setChatMessages(prev => [...prev, assistantMsg]);
    setIsLoadingChat(false);
  };

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const uid = formData.get('uid') as string;
    const name = formData.get('name') as string;
    const newUser: User = {
      id: `USR-${Date.now()}`,
      name: name || 'Gamer',
      uid,
      balance: 0,
      isAdmin: uid === ADMIN_UID
    };
    setCurrentUser(newUser);
    navigate('#/');
  };

  // --- Views ---

  const renderHome = () => (
    <div className="space-y-8 animate-fadeIn">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden h-48 md:h-72 lg:h-96">
        <img 
          src={settings.heroBannerUrl} 
          alt="Hero" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent flex items-end p-6 md:p-10">
          <div className="space-y-2">
            <h1 className="text-3xl md:text-5xl font-black font-orbitron text-white neon-text-cyan">
              {settings.siteName}
            </h1>
            <p className="text-sm md:text-base text-cyan-200/80 max-w-lg">
              The most trusted diamond top-up platform in Bangladesh. Instant delivery within 20 minutes!
            </p>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="bg-slate-900/50 border-y border-cyan-500/20 py-2 overflow-hidden flex items-center">
        <div className="bg-rose-600 text-white text-[10px] font-bold px-3 py-1 rounded-r-full mr-4 shrink-0 z-10">NOTICE</div>
        <div className="marquee-content text-sm font-medium text-cyan-300">
          {settings.marqueeText}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 justify-center">
        {Object.values(Category).map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all border-2 ${
              activeCategory === cat 
                ? 'bg-cyan-600 border-cyan-400 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)]' 
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Package Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {filteredPackages.map(pkg => (
          <PackageCard 
            key={pkg.id} 
            pkg={pkg} 
            taxRate={settings.taxRate}
            onBuy={(p) => {
              setSelectedPackage(p);
              setIsCheckoutOpen(true);
            }} 
          />
        ))}
        {filteredPackages.length === 0 && (
          <div className="col-span-full py-20 text-center text-slate-500">
            No items found in this category.
          </div>
        )}
      </div>

      {/* Notice Board */}
      <div className="glass p-6 rounded-3xl border-l-4 border-rose-500">
        <h4 className="font-bold text-rose-500 mb-2 flex items-center gap-2">
          <i className="fas fa-bullhorn"></i> Important Information
        </h4>
        <p className="text-sm text-slate-300 whitespace-pre-line">{settings.notice}</p>
      </div>
    </div>
  );

  const renderOrders = () => (
    <div className="space-y-6 animate-fadeIn min-h-[60vh]">
      <h2 className="text-2xl font-bold font-orbitron text-cyan-400">Order History</h2>
      {orders.length === 0 ? (
        <div className="glass p-12 text-center rounded-3xl">
          <i className="fas fa-history text-5xl text-slate-700 mb-4"></i>
          <p className="text-slate-500">You haven't placed any orders yet.</p>
          <button onClick={() => navigate('#/')} className="mt-4 text-cyan-400 font-bold hover:underline">Start Shopping</button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.id} className="glass p-4 rounded-2xl border-l-4 border-cyan-500 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-500">{order.id}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                    order.status === OrderStatus.COMPLETED ? 'bg-emerald-600' : 
                    order.status === OrderStatus.REJECTED ? 'bg-rose-600' : 'bg-amber-600'
                  }`}>
                    {order.status}
                  </span>
                </div>
                <h3 className="font-bold text-lg">{order.packageName}</h3>
                <p className="text-xs text-slate-400">UID: {order.playerUid} | Date: {new Date(order.timestamp).toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-white">৳{order.totalPayable.toFixed(1)}</p>
                <p className="text-xs text-slate-500">via {order.paymentMethod}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderAdmin = () => {
    if (!isAdmin) return <div className="p-20 text-center">Unauthorized Access</div>;

    return (
      <div className="space-y-10 pb-20 animate-fadeIn">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold font-orbitron text-pink-500">Admin Dashboard</h2>
          <div className="flex gap-2">
            <button 
              onClick={() => {
                const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ packages, orders, settings }));
                const downloadAnchorNode = document.createElement('a');
                downloadAnchorNode.setAttribute("href", dataStr);
                downloadAnchorNode.setAttribute("download", "jio_backup.json");
                document.body.appendChild(downloadAnchorNode);
                downloadAnchorNode.click();
                downloadAnchorNode.remove();
              }}
              className="px-4 py-2 bg-slate-800 rounded-lg text-xs font-bold hover:bg-slate-700"
            >
              Export JSON
            </button>
          </div>
        </div>

        {/* Orders Management */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold">Manage Orders</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left glass rounded-xl overflow-hidden border-collapse">
              <thead>
                <tr className="bg-slate-800 text-slate-300 text-xs font-bold uppercase tracking-wider">
                  <th className="p-4">Order ID</th>
                  <th className="p-4">Item</th>
                  <th className="p-4">UID / Name</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {orders.map(order => (
                  <tr key={order.id} className="hover:bg-slate-800/30">
                    <td className="p-4 font-mono text-[10px] text-slate-400">{order.id}</td>
                    <td className="p-4">
                      <div className="font-bold text-sm">{order.packageName}</div>
                      <div className="text-[10px] text-slate-500">৳{order.totalPayable.toFixed(1)}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-sm">{order.playerUid}</div>
                      <div className="text-[10px] text-slate-500">{order.playerName || '-'}</div>
                    </td>
                    <td className="p-4 text-xs">
                      <div>{order.paymentMethod}</div>
                      <div className="text-slate-500 text-[10px]">TXID: {order.transactionId}</div>
                    </td>
                    <td className="p-4">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        order.status === OrderStatus.COMPLETED ? 'bg-emerald-600' : 
                        order.status === OrderStatus.REJECTED ? 'bg-rose-600' : 'bg-amber-600'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="p-4">
                      {order.status === OrderStatus.PENDING && (
                        <div className="flex gap-2">
                          <button 
                            onClick={() => {
                              const newOrders = orders.map(o => o.id === order.id ? { ...o, status: OrderStatus.COMPLETED } : o);
                              setOrders(newOrders);
                            }}
                            className="p-2 bg-emerald-600 hover:bg-emerald-500 rounded text-xs"
                          >
                            <i className="fas fa-check"></i>
                          </button>
                          <button 
                            onClick={() => {
                              const newOrders = orders.map(o => o.id === order.id ? { ...o, status: OrderStatus.REJECTED } : o);
                              setOrders(newOrders);
                            }}
                            className="p-2 bg-rose-600 hover:bg-rose-500 rounded text-xs"
                          >
                            <i className="fas fa-times"></i>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Site Settings */}
        <div className="grid md:grid-cols-2 gap-8">
          <div className="glass p-6 rounded-3xl space-y-4">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <i className="fas fa-cog"></i> General Settings
            </h3>
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs text-slate-400">Site Name</span>
                <input 
                  value={settings.siteName} 
                  onChange={e => setSettings({...settings, siteName: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm mt-1 focus:ring-1 focus:ring-cyan-500"
                />
              </label>
              <label className="block">
                <span className="text-xs text-slate-400">Marquee Text</span>
                <textarea 
                  value={settings.marqueeText} 
                  onChange={e => setSettings({...settings, marqueeText: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm mt-1 focus:ring-1 focus:ring-cyan-500 h-20"
                />
              </label>
              <label className="block">
                <span className="text-xs text-slate-400">Tax Rate (%)</span>
                <input 
                  type="number"
                  value={settings.taxRate} 
                  onChange={e => setSettings({...settings, taxRate: Number(e.target.value)})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm mt-1 focus:ring-1 focus:ring-cyan-500"
                />
              </label>
            </div>
          </div>

          <div className="glass p-6 rounded-3xl space-y-4">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <i className="fas fa-wallet"></i> Payment Methods
            </h3>
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs text-slate-400">bKash Number</span>
                <input 
                  value={settings.bkashNumber} 
                  onChange={e => setSettings({...settings, bkashNumber: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm mt-1 focus:ring-1 focus:ring-cyan-500"
                />
              </label>
              <label className="block">
                <span className="text-xs text-slate-400">Nagad Number</span>
                <input 
                  value={settings.nagadNumber} 
                  onChange={e => setSettings({...settings, nagadNumber: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm mt-1 focus:ring-1 focus:ring-cyan-500"
                />
              </label>
              <label className="block">
                <span className="text-xs text-slate-400">Binance ID</span>
                <input 
                  value={settings.binanceId} 
                  onChange={e => setSettings({...settings, binanceId: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm mt-1 focus:ring-1 focus:ring-cyan-500"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Package Management */}
        <div className="glass p-6 rounded-3xl space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold">Manage Packages</h3>
            <button 
              onClick={() => {
                const newPkg: Package = {
                  id: Date.now().toString(),
                  name: 'New Package',
                  amount: 0,
                  price: 0,
                  category: Category.FREE_FIRE,
                  deliveryTime: 'Instant',
                  tag: Tag.NONE
                };
                setPackages([newPkg, ...packages]);
              }}
              className="px-4 py-2 bg-emerald-600 rounded-lg text-xs font-bold hover:bg-emerald-500"
            >
              Add New Package
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {packages.map(pkg => (
              <div key={pkg.id} className="p-4 border border-slate-700 rounded-xl space-y-2 relative">
                <button 
                  onClick={() => setPackages(packages.filter(p => p.id !== pkg.id))}
                  className="absolute top-2 right-2 text-slate-500 hover:text-rose-500"
                >
                  <i className="fas fa-trash"></i>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <input 
                    value={pkg.name} 
                    onChange={e => setPackages(packages.map(p => p.id === pkg.id ? {...p, name: e.target.value} : p))}
                    className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[10px]"
                    placeholder="Name"
                  />
                  <input 
                    type="number"
                    value={pkg.price} 
                    onChange={e => setPackages(packages.map(p => p.id === pkg.id ? {...p, price: Number(e.target.value)} : p))}
                    className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[10px]"
                    placeholder="Price"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select 
                    value={pkg.category} 
                    onChange={e => setPackages(packages.map(p => p.id === pkg.id ? {...p, category: e.target.value as Category} : p))}
                    className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[10px]"
                  >
                    {Object.values(Category).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select 
                    value={pkg.tag} 
                    onChange={e => setPackages(packages.map(p => p.id === pkg.id ? {...p, tag: e.target.value as Tag} : p))}
                    className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[10px]"
                  >
                    {Object.values(Tag).map(t => <option key={t} value={t}>{t || 'None'}</option>)}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (currentHash) {
      case '#/': return renderHome();
      case '#/orders': return renderOrders();
      case '#/admin': return renderAdmin();
      case '#/login': return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 animate-fadeIn">
          <form onSubmit={handleLogin} className="glass p-8 rounded-3xl w-full max-w-md space-y-6">
            <h2 className="text-2xl font-bold text-center font-orbitron text-cyan-400">Gamer Profile</h2>
            <div className="space-y-4">
              <label className="block">
                <span className="text-sm text-slate-400">Full Name</span>
                <input 
                  name="name"
                  placeholder="Player Name"
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm mt-1 focus:ring-1 focus:ring-cyan-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-slate-400">Free Fire UID (Required)</span>
                <input 
                  name="uid"
                  placeholder="Enter Player UID"
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm mt-1 focus:ring-1 focus:ring-cyan-500"
                />
              </label>
            </div>
            <button type="submit" className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 rounded-xl font-bold shadow-lg shadow-cyan-900/40 transition-all">
              Login to Store
            </button>
          </form>
        </div>
      );
      default: return renderHome();
    }
  };

  return (
    <div className="min-h-screen flex flex-col selection:bg-cyan-500 selection:text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-slate-800 px-4 py-4 md:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div 
            onClick={() => navigate('#/')}
            className="flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <i className="fas fa-bolt text-white text-xl"></i>
            </div>
            <span className="text-xl md:text-2xl font-black font-orbitron text-white hidden sm:block tracking-tighter">
              JIO<span className="text-cyan-400">TOPUP</span>
            </span>
          </div>

          <nav className="flex items-center gap-2 md:gap-6">
            <button 
              onClick={() => navigate('#/')} 
              className={`text-sm font-bold transition-all px-3 py-1.5 rounded-lg ${currentHash === '#/' ? 'text-cyan-400 bg-cyan-400/10' : 'text-slate-400 hover:text-white'}`}
            >
              Home
            </button>
            <button 
              onClick={() => navigate('#/orders')} 
              className={`text-sm font-bold transition-all px-3 py-1.5 rounded-lg ${currentHash === '#/orders' ? 'text-cyan-400 bg-cyan-400/10' : 'text-slate-400 hover:text-white'}`}
            >
              My Orders
            </button>
            {isAdmin && (
              <button 
                onClick={() => navigate('#/admin')} 
                className={`text-sm font-bold transition-all px-3 py-1.5 rounded-lg ${currentHash === '#/admin' ? 'text-pink-400 bg-pink-400/10' : 'text-slate-400 hover:text-white'}`}
              >
                Admin
              </button>
            )}
            
            {!currentUser ? (
              <button 
                onClick={() => navigate('#/login')}
                className="bg-white text-slate-950 px-5 py-2 rounded-xl text-sm font-bold hover:bg-cyan-100 transition-all"
              >
                Login
              </button>
            ) : (
              <div className="flex items-center gap-3 bg-slate-800/50 p-1.5 rounded-full pr-4 border border-slate-700">
                <div className="w-8 h-8 bg-cyan-600 rounded-full flex items-center justify-center text-xs font-bold">
                  {currentUser.name[0]}
                </div>
                <div className="hidden md:block">
                  <p className="text-[10px] text-slate-400 leading-none">Hello,</p>
                  <p className="text-xs font-bold leading-tight">{currentUser.name}</p>
                </div>
                <button 
                  onClick={() => {
                    setCurrentUser(null);
                    localStorage.removeItem('jio_user');
                    navigate('#/');
                  }}
                  className="text-slate-500 hover:text-rose-500 text-sm ml-2"
                >
                  <i className="fas fa-sign-out-alt"></i>
                </button>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8">
        {renderContent()}
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-800 p-8 md:p-12">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-cyan-600 rounded-lg flex items-center justify-center">
                <i className="fas fa-bolt text-white"></i>
              </div>
              <span className="text-lg font-bold font-orbitron">JIO TOPUP</span>
            </div>
            <p className="text-sm text-slate-400">
              The leading gaming shop in Bangladesh. Providing fastest delivery and 24/7 support for all your favorite games.
            </p>
            <div className="flex gap-4">
              <a href={settings.telegramLink} className="text-slate-400 hover:text-cyan-400 text-xl"><i className="fab fa-telegram"></i></a>
              <a href={`https://wa.me/${settings.whatsappNumber}`} className="text-slate-400 hover:text-emerald-400 text-xl"><i className="fab fa-whatsapp"></i></a>
              <a href="#" className="text-slate-400 hover:text-blue-400 text-xl"><i className="fab fa-facebook"></i></a>
            </div>
          </div>

          <div>
            <h5 className="font-bold mb-4 text-white uppercase text-sm tracking-wider">Services</h5>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><a href="#" className="hover:text-cyan-400">Diamond TopUp</a></li>
              <li><a href="#" className="hover:text-cyan-400">Weekly Membership</a></li>
              <li><a href="#" className="hover:text-cyan-400">Monthly Membership</a></li>
              <li><a href="#" className="hover:text-cyan-400">Voucher Shop</a></li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold mb-4 text-white uppercase text-sm tracking-wider">Policies</h5>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><a href="#" className="hover:text-cyan-400">Terms of Service</a></li>
              <li><a href="#" className="hover:text-cyan-400">Refund Policy</a></li>
              <li><a href="#" className="hover:text-cyan-400">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-cyan-400">Delivery Rules</a></li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold mb-4 text-white uppercase text-sm tracking-wider">Payment Partners</h5>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-900 rounded-lg p-3 border border-slate-800 flex items-center justify-center h-12 grayscale hover:grayscale-0 transition-all">
                <img src="https://upload.wikimedia.org/wikipedia/commons/8/88/Bkash_logo.png" alt="bKash" className="h-4" />
              </div>
              <div className="bg-slate-900 rounded-lg p-3 border border-slate-800 flex items-center justify-center h-12 grayscale hover:grayscale-0 transition-all">
                <img src="https://upload.wikimedia.org/wikipedia/commons/a/ab/Nagad_Logo.png" alt="Nagad" className="h-6" />
              </div>
              <div className="bg-slate-900 rounded-lg p-3 border border-slate-800 flex items-center justify-center h-12 grayscale hover:grayscale-0 transition-all col-span-2">
                <img src="https://upload.wikimedia.org/wikipedia/commons/e/e4/Binance_logo.png" alt="Binance" className="h-4" />
              </div>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-slate-900 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {settings.siteName}. All rights reserved. Managed by Senior Engineer.
        </div>
      </footer>

      {/* Checkout Modal */}
      {isCheckoutOpen && selectedPackage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl relative">
            <button 
              onClick={() => setIsCheckoutOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white z-10"
            >
              <i className="fas fa-times text-xl"></i>
            </button>

            <div className="bg-gradient-to-r from-cyan-600 to-blue-600 p-6">
              <h3 className="text-xl font-bold font-orbitron">Secure Checkout</h3>
              <p className="text-cyan-100 text-sm opacity-80">Instant Delivery to your Game ID</p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              handlePlaceOrder({
                playerUid: fd.get('uid') as string,
                playerName: fd.get('name') as string,
                senderNumber: fd.get('sender') as string,
                transactionId: fd.get('txid') as string,
                paymentMethod: fd.get('payment') as string,
              });
            }} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
              
              <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-slate-400 text-sm">Package</span>
                  <span className="font-bold text-white">{selectedPackage.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 text-sm">Total Payable</span>
                  <span className="text-xl font-bold text-cyan-400">৳{(selectedPackage.price * (1 + settings.taxRate / 100)).toFixed(1)}</span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-400">Player UID</span>
                    <input name="uid" defaultValue={currentUser?.uid} required className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-sm outline-none focus:ring-1 focus:ring-cyan-500" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-400">In-game Name</span>
                    <input name="name" defaultValue={currentUser?.name} className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-sm outline-none focus:ring-1 focus:ring-cyan-500" />
                  </label>
                </div>

                <div className="space-y-2">
                  <span className="text-xs text-slate-400">Select Payment Method</span>
                  <div className="grid grid-cols-3 gap-2">
                    {['bKash', 'Nagad', 'Binance'].map(method => (
                      <label key={method} className="cursor-pointer">
                        <input type="radio" name="payment" value={method} defaultChecked={method === 'bKash'} className="hidden peer" />
                        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl text-center text-xs font-bold text-slate-400 peer-checked:bg-cyan-600/20 peer-checked:border-cyan-500 peer-checked:text-cyan-400 transition-all">
                          {method}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="bg-amber-600/10 border border-amber-500/30 p-4 rounded-2xl text-xs space-y-2 text-amber-200">
                  <p className="font-bold">Payment Instructions:</p>
                  <ol className="list-decimal ml-4 space-y-1 opacity-80">
                    <li>Send "Send Money" or "Cash Out" to: <b>{settings.bkashNumber}</b></li>
                    <li>Copy your Transaction ID (TRX ID).</li>
                    <li>Enter the ID below and click confirm.</li>
                  </ol>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-400">Sender Number</span>
                    <input name="sender" required placeholder="01XXX-XXXXXX" className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-sm outline-none focus:ring-1 focus:ring-cyan-500" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-400">Transaction ID</span>
                    <input name="txid" required placeholder="X7H8K9..." className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-sm outline-none focus:ring-1 focus:ring-cyan-500" />
                  </label>
                </div>
              </div>

              <button type="submit" className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 rounded-2xl font-bold shadow-xl shadow-cyan-950 transition-all mt-4">
                Confirm Order & Pay
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating Chat Assistant */}
      <div className="fixed bottom-6 right-6 z-50">
        {!isChatOpen ? (
          <button 
            onClick={() => setIsChatOpen(true)}
            className="w-16 h-16 bg-gradient-to-br from-pink-600 to-rose-600 rounded-full flex items-center justify-center shadow-2xl shadow-rose-950 hover:scale-110 active:scale-95 transition-all group"
          >
            <i className="fas fa-comment-dots text-white text-2xl group-hover:animate-bounce"></i>
            <span className="absolute -top-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500"></span>
            </span>
          </button>
        ) : (
          <div className="glass w-80 md:w-96 rounded-3xl shadow-2xl flex flex-col h-[500px] border-cyan-500/30 overflow-hidden animate-slideUp">
            <div className="bg-gradient-to-r from-cyan-600 to-pink-600 p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-md">
                  <i className="fas fa-robot text-white"></i>
                </div>
                <div>
                  <h4 className="font-bold text-sm">Jio Bot Assistant</h4>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                    <span className="text-[10px] text-cyan-100 opacity-80">Online & Ready</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="text-white hover:opacity-70">
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-slate-900/40">
              <div className="glass p-3 rounded-2xl text-xs text-slate-300">
                👋 Hello! I'm your Free Fire assistant. Ask me anything about diamonds, membership, or tips!
              </div>
              {chatMessages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl text-xs ${
                    msg.role === 'user' 
                      ? 'bg-cyan-600 text-white rounded-br-none' 
                      : 'glass border-slate-700 text-slate-200 rounded-bl-none'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isLoadingChat && (
                <div className="flex justify-start">
                  <div className="glass p-3 rounded-2xl rounded-bl-none flex gap-1">
                    <span className="w-1 h-1 bg-slate-400 rounded-full animate-bounce"></span>
                    <span className="w-1 h-1 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1 h-1 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-900/80 border-t border-slate-800">
              <div className="flex gap-2">
                <input 
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs outline-none focus:ring-1 focus:ring-cyan-500"
                />
                <button 
                  onClick={handleSendMessage}
                  className="w-10 h-10 bg-cyan-600 hover:bg-cyan-500 rounded-xl flex items-center justify-center transition-all"
                >
                  <i className="fas fa-paper-plane text-xs"></i>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.5s ease-out forwards; }
        .animate-slideUp { animation: slideUp 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
}
