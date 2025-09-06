import React, { useEffect, useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

const uid = () => Math.random().toString(36).slice(2, 9);

export default function App() {
  const summaryRef = useRef();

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

  // --- PDF + Share Functions ---
  const downloadPDF = async () => {
    const element = summaryRef.current;
    const canvas = await html2canvas(element);
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    pdf.save("QuickSplit_Resumen.pdf");
  };

  const shareWhatsApp = () => window.open(`https://wa.me/?text=${encodeURIComponent(place + "\nTotal: " + currency(total))}`);
  const shareTelegram = () => window.open(`https://t.me/share/url?url=${encodeURIComponent(place)}&text=${encodeURIComponent("Total: " + currency(total))}`);
  const shareFacebook = () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(place)}`);
  const shareInstagram = () => alert("Instagram no permite compartir vía web directamente. Puedes descargar PDF e importar en Instagram.");

  // --- Styles ---
  const buttonStyle = "text-white px-4 py-2 rounded-lg shadow-lg font-semibold transition-all duration-200";
  const personBtnStyle = "px-3 py-1 rounded-full text-sm border font-medium transition-all duration-150";

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-yellow-50 p-4 max-w-xl mx-auto font-sans">
      {/* Header */}
      <header className="flex flex-col gap-2 mb-4 items-center">
        <h1 className="text-3xl font-bold text-green-800">QuickSplit 🍽️</h1>
      </header>

      {/* Inputs */}
      <section className="bg-white p-4 rounded-xl shadow mb-4 space-y-2">
        <input className="border px-3 py-2 rounded w-full" placeholder="Nombre del restaurante" value={place} onChange={(e) => setPlace(e.target.value)} />
        <input type="date" className="border px-3 py-2 rounded w-full" value={date} onChange={(e) => setDate(e.target.value)} />
        <div className="flex gap-2 flex-wrap">
          <select className="border px-3 py-2 rounded flex-1" value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)}>
            {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="number" className="border px-2 py-1 rounded w-24" placeholder="Impuesto %" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} />
          <input type="number" className="border px-2 py-1 rounded w-24" placeholder="Propina %" value={tipPct} onChange={(e) => setTipPct(Number(e.target.value))} />
        </div>
      </section>

      {/* Personas */}
      <section className="bg-white p-4 rounded-xl shadow mb-4">
        <h2 className="text-lg font-semibold text-green-700 mb-2">Personas</h2>
        <div className="flex gap-2 mb-2">
          <input className="border px-2 py-1 rounded flex-1" value={personName} onChange={(e) => setPersonName(e.target.value)} placeholder="Nombre" />
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-green-500 text-white px-3 rounded-lg" onClick={() => { addPerson(personName); setPersonName(""); }}>Agregar</motion.button>
        </div>
        <div className="flex flex-wrap gap-2">
          {people.map((p) => (
            <motion.div key={p.id} layout className="flex items-center gap-2 bg-green-50 px-3 py-1 rounded-full shadow">
              <span>{p.name}</span>
              {people.length > 1 && <button className="text-red-600 font-semibold" onClick={() => removePerson(p.id)}>X</button>}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Items */}
      <section className="bg-white p-4 rounded-xl shadow mb-4">
        <h2 className="text-lg font-semibold text-yellow-700 mb-2">Ítems consumidos</h2>
        <div className="flex gap-2 mb-2 flex-wrap">
          <input className="border px-2 py-1 rounded flex-1" placeholder="Producto / Plato" value={itemName} onChange={(e) => setItemName(e.target.value)} />
          <input className="border px-2 py-1 rounded w-24" placeholder="Precio" value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} />
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-yellow-500 text-white px-3 rounded-lg" onClick={() => { addItem(itemName, itemPrice); setItemName(""); setItemPrice(""); }}>Agregar</motion.button>
        </div>
        <div className="space-y-2">
          {items.map((it) => (
            <motion.div key={it.id} layout className="flex flex-col md:flex-row md:items-center gap-2 p-3 border-l-4 border-yellow-300 rounded-lg shadow">
              <div className="flex-1">
                <div className="font-medium">{it.name}</div>
                <div className="text-sm text-slate-600">{currency(it.price)}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {people.map((p) => {
                  const active = it.people.includes(p.id);
                  return (
                    <motion.button key={p.id} onClick={() => toggleAssign(it.id, p.id)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className={`px-3 py-1 rounded-full text-sm border ${active ? "bg-green-500 text-white border-green-500" : "bg-white hover:bg-green-100 border-green-300"}`}>{p.name}</motion.button>
                  );
                })}
              </div>
              <button className="text-red-600 font-semibold" onClick={() => removeItem(it.id)}>X</button>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Botones finales */}
      <div className="flex gap-2 flex-wrap justify-center mb-4">
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-gradient-to-r from-green-500 to-green-600 text-white px-4 py-2 rounded-lg shadow" onClick={() => setShowSummary(true)}>Ver resumen</motion.button>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-gradient-to-r from-pink-500 to-pink-600 text-white px-4 py-2 rounded-lg shadow" onClick={resetAll}>Reiniciar</motion.button>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-gradient-to-r from-yellow-500 to-yellow-600 text-white px-4 py-2 rounded-lg shadow" onClick={() => setShowManual(true)}>Manual</motion.button>
      </div>

      {/* Modal Resumen */}
      <AnimatePresence>
        {showSummary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4 overflow-auto">
            <motion.div ref={summaryRef} initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-xl p-6">
              <button className="absolute top-2 right-2 text-red-600 font-bold text-xl" onClick={() => setShowSummary(false)}>×</button>
              <h2 className="text-2xl font-bold text-green-700 mb-4">Resumen QuickSplit</h2>
              <p className="mb-3 font-semibold">{place || "Nombre del restaurante"} - {date}</p>
              <div className="space-y-3">
                {people.map((p) => (
                  <motion.div key={p.id} layout className="flex justify-between p-3 border-l-4 border-green-400 rounded-lg shadow bg-green-50">
                    <div>
                      <div className="font-medium text-lg">{p.name}</div>
                      <div className="text-sm text-slate-600">Subtotal: {currency(perPerson[p.id]?.items)} | Impuesto: {currency(perPerson[p.id]?.tax)} | Propina: {currency(perPerson[p.id]?.tip)}</div>
                    </div>
                    <div className="font-bold text-green-800 text-lg">{currency(perPerson[p.id]?.total)}</div>
                  </motion.div>
                ))}
              </div>
              <div className="text-right mt-4 font-bold text-xl text-green-900">Total general: {currency(total)}</div>
              <div className="flex gap-2 flex-wrap justify-center mt-4">
                <button className="bg-blue-500 text-white px-3 py-2 rounded-lg shadow" onClick={downloadPDF}>Descargar PDF</button>
                <button className="bg-green-500 text-white px-3 py-2 rounded-lg shadow" onClick={shareWhatsApp}>WhatsApp</button>
                <button className="bg-blue-600 text-white px-3 py-2 rounded-lg shadow" onClick={shareTelegram}>Telegram</button>
                <button className="bg-blue-700 text-white px-3 py-2 rounded-lg shadow" onClick={shareFacebook}>Facebook</button>
                <button className="bg-pink-500 text-white px-3 py-2 rounded-lg shadow" onClick={shareInstagram}>Instagram</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Manual */}
      <AnimatePresence>
        {showManual && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4 overflow-auto">
            <motion.div initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6">
              <button className="absolute top-2 right-2 text-red-600 font-bold text-xl" onClick={() => setShowManual(false)}>×</button>
              <h2 className="text-xl font-bold text-green-700 mb-4">Manual de QuickSplit</h2>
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
