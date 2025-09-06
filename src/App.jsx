import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const uid = () => Math.random().toString(36).slice(2, 9);

export default function App() {
  const [people, setPeople] = useState(() => {
    const cached = localStorage.getItem("qs_people");
    return cached ? JSON.parse(cached) : [{ id: uid(), name: "Tú" }];
  });
  const [items, setItems] = useState(() => {
    const cached = localStorage.getItem("qs_items");
    return cached ? JSON.parse(cached) : [];
  });
  const [taxPct, setTaxPct] = useState(() => Number(localStorage.getItem("qs_tax") || 0));
  const [tipPct, setTipPct] = useState(() => Number(localStorage.getItem("qs_tip") || 10));
  const [place, setPlace] = useState(() => localStorage.getItem("qs_place") || "");
  const [currencyCode, setCurrencyCode] = useState(() => localStorage.getItem("qs_currency") || "USD");
  const [date, setDate] = useState(() => localStorage.getItem("qs_date") || new Date().toISOString().slice(0, 10));
  const [showManual, setShowManual] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  const [personName, setPersonName] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");

  useEffect(() => localStorage.setItem("qs_people", JSON.stringify(people)), [people]);
  useEffect(() => localStorage.setItem("qs_items", JSON.stringify(items)), [items]);
  useEffect(() => localStorage.setItem("qs_tax", String(taxPct)), [taxPct]);
  useEffect(() => localStorage.setItem("qs_tip", String(tipPct)), [tipPct]);
  useEffect(() => localStorage.setItem("qs_place", place), [place]);
  useEffect(() => localStorage.setItem("qs_currency", currencyCode), [currencyCode]);
  useEffect(() => localStorage.setItem("qs_date", date), [date]);

  const currency = (n) => new Intl.NumberFormat(undefined, { style: "currency", currency: currencyCode }).format(Number(n) || 0);

  const addPerson = (name) => {
    const n = name?.trim();
    if (!n) return;
    setPeople((p) => [...p, { id: uid(), name: n }]);
  };

  const removePerson = (id) => {
    if (!confirm("Eliminar persona?")) return;
    setPeople((p) => p.filter((x) => x.id !== id));
    setItems((its) => its.map((it) => ({ ...it, people: it.people.filter((pid) => pid !== id) })));
  };

  const addItem = (name, price) => {
    const n = name?.trim();
    const val = Number(price);
    if (!n || isNaN(val) || val <= 0) return;
    setItems((its) => [...its, { id: uid(), name: n, price: val, people: [] }]);
  };

  const removeItem = (id) => {
    if (!confirm("Eliminar ítem?")) return;
    setItems((its) => its.filter((x) => x.id !== id));
  };

  const toggleAssign = (itemId, personId) => {
    setItems((its) =>
      its.map((it) =>
        it.id !== itemId
          ? it
          : { ...it, people: it.people.includes(personId) ? it.people.filter((id) => id !== personId) : [...it.people, personId] }
      )
    );
  };

  const subtotal = useMemo(() => items.reduce((s, it) => s + Number(it.price || 0), 0), [items]);
  const tax = useMemo(() => (subtotal * (Number(taxPct) || 0)) / 100, [subtotal, taxPct]);
  const tip = useMemo(() => (subtotal * (Number(tipPct) || 0)) / 100, [subtotal, tipPct]);
  const total = subtotal + tax + tip;

  const perPerson = useMemo(() => {
    const base = Object.fromEntries(people.map((p) => [p.id, 0]));
    items.forEach((it) => {
      const assigned = it.people.length ? it.people : people.map((p) => p.id);
      const share = it.price / assigned.length;
      assigned.forEach((pid) => (base[pid] += share));
    });
    const sumBase = Object.values(base).reduce((a, b) => a + b, 0) || 1;
    const result = {};
    for (const pid of Object.keys(base)) {
      const ratio = base[pid] / sumBase;
      result[pid] = {
        items: base[pid],
        tax: tax * ratio,
        tip: tip * ratio,
        total: base[pid] + tax * ratio + tip * ratio,
      };
    }
    return result;
  }, [people, items, tax, tip]);

  const resetAll = () => {
    if (!confirm("¿Reiniciar todo?")) return;
    setPeople([{ id: uid(), name: "Tú" }]);
    setItems([]);
    setTaxPct(0);
    setTipPct(10);
    setPlace("");
    setCurrencyCode("USD");
    setDate(new Date().toISOString().slice(0, 10));
    localStorage.clear();
  };

  const currencies = ["USD", "EUR", "MXN", "COP", "PEN", "CLP", "ARS", "BRL", "DOP", "UYU", "PYG", "BOB", "GTQ", "HNL", "NIO", "CRC", "VES"];

  // --- Diseño estilo UberEats: colores vivos, tarjetas, gradientes ---
  const buttonStyle = "text-white px-4 py-2 rounded-lg shadow-lg font-semibold transition-all duration-200";
  const personBtnStyle = "px-3 py-1 rounded-full text-sm border font-medium transition-all duration-150";

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-purple-50 p-6 max-w-6xl mx-auto font-sans">

      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
        <h1 className="text-3xl font-bold text-teal-800">QuickSplit 🍽️</h1>
        <div className="flex flex-wrap gap-2">
          <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className={`${buttonStyle} bg-gradient-to-r from-teal-400 to-teal-500`} onClick={() => setShowSummary(true)}>Ver resumen</motion.button>
          <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className={`${buttonStyle} bg-gradient-to-r from-orange-400 to-orange-500`} onClick={resetAll}>Reiniciar</motion.button>
          <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className={`${buttonStyle} bg-gradient-to-r from-purple-400 to-purple-500`} onClick={() => setShowManual(true)}>Manual</motion.button>
        </div>
      </header>

      {/* Información rápida */}
      <section className="bg-white p-4 rounded-xl shadow-md mb-6 flex flex-col md:flex-row gap-4 items-center">
        <input className="border px-3 py-2 rounded w-full md:w-64" value={place} placeholder="Nombre del restaurante" onChange={(e) => setPlace(e.target.value)} />
        <input type="date" className="border px-3 py-2 rounded w-full md:w-40" value={date} onChange={(e) => setDate(e.target.value)} />
        <select className="border px-3 py-2 rounded" value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)}>
          {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex flex-col w-28">
          <label className="text-sm font-semibold">Impuesto %</label>
          <input type="number" className="border px-2 py-1 rounded" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} />
        </div>
        <div className="flex flex-col w-28">
          <label className="text-sm font-semibold">Propina %</label>
          <input type="number" className="border px-2 py-1 rounded" value={tipPct} onChange={(e) => setTipPct(Number(e.target.value))} />
        </div>
      </section>

      <main className="grid md:grid-cols-2 gap-6">

        {/* Personas */}
        <section className="bg-white rounded-xl shadow-lg p-4">
          <h2 className="font-semibold text-lg mb-3 text-teal-700">Personas</h2>
          <div className="flex gap-2 mb-3">
            <input className="border px-2 py-1 rounded flex-1" value={personName} onChange={(e) => setPersonName(e.target.value)} placeholder="Nombre" />
            <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className="bg-gradient-to-r from-teal-400 to-teal-500 text-white px-3 rounded-lg" onClick={() => { addPerson(personName); setPersonName(""); }}>Agregar</motion.button>
          </div>
          <div className="flex flex-col gap-2">
            <AnimatePresence>
              {people.map((p) => (
                <motion.div key={p.id} layout initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="flex justify-between items-center p-2 rounded-lg bg-teal-50 hover:bg-teal-100 shadow-sm">
                  <span>{p.name}</span>
                  {people.length > 1 && <button className="text-red-600 font-semibold" onClick={() => removePerson(p.id)}>X</button>}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {/* Ítems */}
        <section className="bg-white rounded-xl shadow-lg p-4">
          <h2 className="font-semibold text-lg mb-3 text-orange-700">Ítems consumidos</h2>
          <div className="grid md:grid-cols-6 gap-2 mb-3">
            <input className="border px-2 py-1 md:col-span-3 rounded" value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Producto / Plato" />
            <input className="border px-2 py-1 md:col-span-2 rounded" value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} placeholder="Precio" />
            <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className="bg-gradient-to-r from-orange-400 to-orange-500 text-white px-3 rounded-lg" onClick={() => { addItem(itemName, itemPrice); setItemName(""); setItemPrice(""); }}>Agregar ítem</motion.button>
          </div>
          <div className="space-y-2">
            <AnimatePresence>
              {items.map((it) => (
                <motion.div key={it.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex flex-col md:flex-row md:items-center gap-2 p-3 border-l-4 border-orange-300 rounded-lg shadow hover:shadow-md bg-white transition">
                  <div className="flex-1">
                    <div className="font-medium">{it.name}</div>
                    <div className="text-sm text-slate-600">{currency(it.price)}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {people.map((p) => {
                      const active = it.people.includes(p.id);
                      return (
                        <motion.button
                          key={p.id}
                          onClick={() => toggleAssign(it.id, p.id)}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className={`${personBtnStyle} ${active ? "bg-teal-500 text-white border-teal-500" : "bg-white hover:bg-teal-100 border-teal-300"}`}
                        >
                          {p.name}
                        </motion.button>
                      );
                    })}
                  </div>
                  <button className="text-red-600 font-semibold" onClick={() => removeItem(it.id)}>X</button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* Modal Resumen */}
      <AnimatePresence>
        {showSummary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <motion.div initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 overflow-y-auto max-h-[90vh]">
              <button className="absolute top-2 right-2 text-red-600 font-bold text-xl" onClick={() => setShowSummary(false)}>×</button>
              <h2 className="text-2xl font-bold text-teal-700 mb-4">Resumen QuickSplit</h2>
              <p className="mb-3 font-semibold">{place || "Nombre del restaurante"} - {date}</p>
              <div className="space-y-3">
                {people.map((p) => (
                  <motion.div key={p.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex justify-between p-3 border-l-4 border-teal-400 rounded-lg shadow bg-teal-50">
                    <div>
                      <div className="font-medium text-lg">{p.name}</div>
                      <div className="text-sm text-slate-600">Subtotal: {currency(perPerson[p.id]?.items)} | Impuesto: {currency(perPerson[p.id]?.tax)} | Propina: {currency(perPerson[p.id]?.tip)}</div>
                    </div>
                    <div className="font-bold text-teal-800 text-lg">{currency(perPerson[p.id]?.total)}</div>
                  </motion.div>
                ))}
              </div>
              <div className="text-right mt-4 font-bold text-xl text-teal-900">Total general: {currency(total)}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Manual */}
      <AnimatePresence>
        {showManual && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <motion.div initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 overflow-y-auto max-h-[90vh]">
              <button className="absolute top-2 right-2 text-red-600 font-bold text-xl" onClick={() => setShowManual(false)}>×</button>
              <h2 className="text-xl font-bold text-purple-700 mb-4">Manual de QuickSplit</h2>
              <ol className="list-decimal list-inside space-y-2 text-slate-700">
                <li>Agrega los nombres de las personas que compartirán la cuenta.</li>
                <li>Agrega los ítems consumidos indicando el nombre y precio.</li>
                <li>Asigna cada ítem a las personas que lo consumieron (si nadie está seleccionado, se dividirá entre todos).</li>
                <li>Configura el impuesto y propina con su porcentaje correspondiente.</li>
                <li>Selecciona la moneda, el restaurante y la fecha de consumo.</li>
                <li>Pulsa "Ver resumen" para abrir la ventana de resumen con totales por persona y total general.</li>
                <li>Puedes reiniciar todo con el botón "Reiniciar".</li>
              </ol>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
