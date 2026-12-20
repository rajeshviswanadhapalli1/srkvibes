import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import BarcodeSvg from '../components/BarcodeSvg';
import { BusyButton } from '../components/Busy';
import { useToast } from '../components/Toast';
import { COLOR_LIBRARY, mergeSwatches } from '../data/colors';
import { useStore } from '../context/StoreContext';
import { barcodeValue, canManageStock, staffCodeValue } from '../lib/adminAccess';

const STEPS = [
  { id: 1, title: 'Gift details', hint: 'Name, photo and category' },
  { id: 2, title: 'Size and colour', hint: 'What this gift comes in' },
  { id: 3, title: 'Price and staff code', hint: 'Stock, price and barcode' },
];

function ColorChoices({ swatches, selected, onToggle }) {
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [hex, setHex] = useState('#7B1848');
  const visible = swatches.filter((swatch) => swatch.color.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div>
      <input className="input mb-3 max-w-xs" placeholder="Search colours" value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="flex flex-wrap gap-2">
        {visible.map((swatch) => {
          const active = selected.includes(swatch.color);
          return (
            <button key={`${swatch.color}-${swatch.hex}`} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${active ? 'border-maroon bg-rose-50 text-maroon' : 'border-rose-100 bg-white'}`} type="button" onClick={() => onToggle(swatch)}>
              <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: swatch.hex }} />
              {swatch.color}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input aria-label="Custom colour" className="h-10 w-14 cursor-pointer rounded-xl border border-rose-100 bg-white p-1" type="color" value={hex} onChange={(event) => setHex(event.target.value)} />
        <input className="input sm:max-w-xs" placeholder="Add any colour name" value={name} onChange={(event) => setName(event.target.value)} />
        <button className="btn shrink-0" type="button" onClick={() => {
          const color = name.trim();
          if (!color) return;
          onToggle({ color, hex, custom: true });
          setName('');
        }}>Add colour</button>
      </div>
    </div>
  );
}

function keepTyped(value) {
  return String(value ?? '');
}

function makeVariants({ sizes, colors, price, mrp, stock, code, existing }) {
  return sizes.flatMap((size) => colors.map((swatch) => {
    const found = (existing || []).find((variant) => variant.size === size && variant.color === swatch.color);
    if (found) return found;
    const barcode = `tmp-${size}-${swatch.color}`.replace(/\s+/g, '-');
    return { id: barcode, barcode, staffCode: keepTyped(code), size, color: swatch.color, hex: swatch.hex, price: keepTyped(price), mrp: keepTyped(mrp || price), stock: keepTyped(stock) };
  }));
}

function emptyDraft(categories, branches, admin) {
  const category = categories[0];
  const superAdmin = admin?.role === 'superadmin' || admin?.role === 'assistant';
  const draft = {
    id: '',
    name: '',
    category: category?.id || '',
    branch: superAdmin ? (branches[0]?.id || 'srkvibes') : (admin?.branch || ''),
    description: '',
    image: category?.image || '',
    selectedSizes: (category?.sizes || []).slice(0, 1),
    selectedColors: (category?.colors || []).slice(0, 1).map((color) => color.color),
    price: '',
    mrp: '',
    stock: '',
    code: '',
    extraColors: [],
    variants: [],
  };
  draft.variants = makeVariants({
    sizes: draft.selectedSizes,
    colors: (category?.colors || []).filter((color) => draft.selectedColors.includes(color.color)),
    price: draft.price,
    mrp: draft.mrp,
    stock: draft.stock,
    code: draft.code,
    existing: [],
  });
  return draft;
}

function draftFromProduct(product, categories) {
  const category = categories.find((item) => item.id === product.category);
  const known = mergeSwatches(category?.colors || [], COLOR_LIBRARY);
  const extraColors = mergeSwatches(product.variants.filter((variant) => !known.some((swatch) => swatch.color.toLowerCase() === variant.color.toLowerCase())));
  return {
    ...product,
    extraColors,
    selectedSizes: [...new Set(product.variants.map((variant) => variant.size))],
    selectedColors: [...new Set(product.variants.map((variant) => variant.color))],
    price: keepTyped(product.variants[0]?.price ?? ''),
    mrp: keepTyped(product.variants[0]?.mrp ?? ''),
    stock: keepTyped(product.variants[0]?.stock ?? ''),
    code: staffCodeValue(product.variants[0]?.staffCode || ''),
    variants: (product.variants || []).map((variant) => ({
      ...variant,
      price: keepTyped(variant.price),
      mrp: keepTyped(variant.mrp),
      stock: keepTyped(variant.stock),
      staffCode: keepTyped(variant.staffCode),
    })),
  };
}

function Stepper({ step, onJump }) {
  return (
    <ol className="grid gap-2 sm:grid-cols-3">
      {STEPS.map((item, index) => {
        const done = step > item.id;
        const active = step === item.id;
        return (
          <li key={item.id}>
            <button
              className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition ${active ? 'border-maroon bg-maroon text-white shadow-card' : done ? 'border-maroon/20 bg-rose-50 text-maroon' : 'border-rose-100 bg-white text-rose-900/50'}`}
              type="button"
              onClick={() => onJump(item.id)}
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ${active ? 'bg-white text-maroon' : done ? 'bg-maroon text-white' : 'bg-rose-50 text-maroon'}`}>
                {done ? '✓' : item.id}
              </span>
              <span className="min-w-0">
                <span className={`block text-[11px] font-semibold uppercase tracking-[0.16em] ${active ? 'text-rose-100' : 'text-maroon-soft'}`}>Step {index + 1}</span>
                <span className="block truncate text-sm font-semibold">{item.title}</span>
                <span className={`block truncate text-xs ${active ? 'text-rose-100' : 'text-rose-900/45'}`}>{item.hint}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export default function AdminProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { categories, branches, admin, saveProduct, getAdminProduct } = useStore();
  const superAdmin = admin?.role === 'superadmin' || admin?.role === 'assistant';
  const stockOn = canManageStock(admin);
  const editingExisting = Boolean(id);
  const [product, setProduct] = useState(null);
  const [missing, setMissing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (!editingExisting) {
      setProduct(null);
      setMissing(false);
      return undefined;
    }
    let active = true;
    getAdminProduct(id).then((item) => {
      if (active) setProduct(item);
    }).catch(() => {
      if (active) setMissing(true);
    });
    return () => { active = false; };
  }, [editingExisting, id, getAdminProduct]);

  useEffect(() => {
    if (editingExisting) {
      if (product) setDraft(draftFromProduct(product, categories));
      return;
    }
    if (categories.length) setDraft(emptyDraft(categories, branches, admin));
  }, [editingExisting, product, categories, branches, admin]);

  useEffect(() => {
    if (!imageFile) {
      setPreview(draft?.image || '');
      return undefined;
    }
    const url = URL.createObjectURL(imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile, draft?.image]);

  const category = useMemo(() => categories.find((item) => item.id === draft?.category), [categories, draft?.category]);

  function rebuild(current, overrides = {}) {
    const next = { ...current, ...overrides };
    const nextCategory = categories.find((item) => item.id === next.category);
    const colors = mergeSwatches(nextCategory?.colors || [], next.extraColors || [], COLOR_LIBRARY)
      .filter((color) => next.selectedColors.includes(color.color));
    next.variants = makeVariants({
      sizes: next.selectedSizes,
      colors,
      price: next.price,
      mrp: next.mrp,
      stock: next.stock,
      code: next.code,
      existing: current.variants,
    });
    return next;
  }

  function setShared(patch) {
    setDraft((current) => {
      const next = { ...current, ...patch };
      next.variants = current.variants.map((variant) => ({
        ...variant,
        price: patch.price !== undefined ? keepTyped(patch.price) : variant.price,
        mrp: patch.mrp !== undefined ? keepTyped(patch.mrp) : variant.mrp,
        stock: patch.stock !== undefined && stockOn ? keepTyped(patch.stock) : variant.stock,
        staffCode: patch.code !== undefined ? keepTyped(patch.code) : variant.staffCode,
      }));
      return next;
    });
  }

  function stepError(target) {
    if (!draft) return 'Preparing the product form…';
    if (target >= 2) {
      if (!draft.name.trim()) return 'Enter the product name.';
      if (!draft.category) return 'Choose a category.';
      if (!draft.id && !imageFile) return 'Upload a product image.';
    }
    if (target >= 3) {
      if (!draft.selectedSizes.length || !draft.selectedColors.length) return 'Choose at least one size and one colour.';
    }
    return '';
  }

  function goTo(next) {
    if (next > step) {
      const message = stepError(next);
      if (message) {
        setFormError(message);
        toast.error(message);
        return;
      }
    }
    setFormError('');
    setStep(next);
  }

  async function save(event) {
    event.preventDefault();
    if (step < 3) {
      goTo(step + 1);
      return;
    }
    const blocked = stepError(3);
    if (blocked) {
      setFormError(blocked);
      toast.error(blocked);
      return;
    }
    if (draft.variants.some((variant) => !staffCodeValue(variant.staffCode))) {
      const message = 'Enter a staff code for every size and colour.';
      setFormError(message);
      toast.error(message);
      return;
    }
    if (draft.variants.some((variant) => variant.price === '')) {
      const message = 'Enter the selling price.';
      setFormError(message);
      toast.error(message);
      return;
    }
    setBusy(true);
    setFormError('');
    try {
      const variants = (draft.variants?.length ? draft.variants : rebuild(draft).variants).map((variant) => ({
        ...variant,
        price: Number(variant.price) || 0,
        mrp: Number(variant.mrp) || Number(variant.price) || 0,
        stock: Number(variant.stock) || 0,
        staffCode: staffCodeValue(variant.staffCode),
        barcode: String(variant.barcode || '').startsWith('tmp-') ? '' : variant.barcode,
      }));
      await saveProduct({ ...draft, code: variants[0]?.staffCode || '', variants }, imageFile);
      toast.success(draft.id ? `${draft.name} updated.` : `${draft.name} added.`);
      navigate('/admin/products');
    } catch (error) {
      setFormError(error.message);
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (missing || (editingExisting && product === null && missing)) {
    return (
      <AdminLayout title="Edit product">
        <div className="card p-6">This product is no longer listed. <Link className="font-semibold text-maroon" to="/admin/products">Back to products</Link></div>
      </AdminLayout>
    );
  }

  if (!draft) {
    return <AdminLayout title={editingExisting ? 'Edit product' : 'Add product'}><div className="card p-6 text-sm text-rose-900/60">Preparing the product form…</div></AdminLayout>;
  }

  return (
    <AdminLayout title={editingExisting ? 'Edit product' : 'Add product'}>
      <form className="space-y-3 pb-28" onSubmit={save}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link className="text-sm font-semibold text-maroon" to="/admin/products">← Back to products</Link>
            <h2 className="mt-1 font-display text-3xl">{editingExisting ? 'Update this gift' : 'Add a new gift'}</h2>
            <p className="text-sm text-rose-900/60">Three short steps. On the last step, type a staff code for each size and colour. Each option gets its own generated barcode.</p>
          </div>
          <p className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-maroon shadow-card">Step {step} of 3</p>
        </div>

        <Stepper step={step} onJump={(next) => goTo(next)} />

        {step === 1 && (
          <section className="card p-4 sm:p-5">
            <h3 className="text-lg font-semibold">Name, photo and category</h3>
            <p className="mt-1 text-sm text-rose-900/60">Start with the gift name and a clear photo. Changing category updates the preview until you upload a photo.</p>
            <div className="mt-4 grid gap-4 lg:grid-cols-[220px_1fr]">
              <label className="grid cursor-pointer place-items-center overflow-hidden rounded-3xl border border-dashed border-rose-200 bg-rose-50">
                {preview ? <img className="h-52 w-full object-cover" src={preview} alt="" /> : <span className="px-4 py-16 text-center text-sm text-rose-900/50">Tap to upload the product photo</span>}
                <input className="sr-only" type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] || null)} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="field sm:col-span-2">Product name<input className="input" required placeholder="Blue car toy" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
                {superAdmin && (
                  <label className="field">Branch
                    <select className="input" value={draft.branch || ''} onChange={(event) => setDraft({ ...draft, branch: event.target.value })}>
                      {(branches || []).map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                    </select>
                  </label>
                )}
                <label className="field">Category
                  <select className="input" value={draft.category} onChange={(event) => {
                    const nextCategory = categories.find((item) => item.id === event.target.value);
                    setDraft(rebuild(draft, {
                      category: event.target.value,
                      image: imageFile || draft.id ? draft.image : (nextCategory?.image || ''),
                      selectedSizes: (nextCategory?.sizes || []).slice(0, 1),
                      selectedColors: (nextCategory?.colors || []).slice(0, 1).map((color) => color.color),
                    }));
                  }}>
                    {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                <label className="field sm:col-span-2">Description<textarea className="input" rows={3} placeholder="What makes this gift special" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
              </div>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="card p-4 sm:p-5">
            <h3 className="text-lg font-semibold">Sizes and colours</h3>
            <p className="mt-1 text-sm text-rose-900/60">Start with one size and one colour. Tap more only when this gift really comes in them.</p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-rose-900/50">{category?.sizeLabel || 'Sizes'}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(category?.sizes || []).map((size) => (
                <button key={size} className={`rounded-full border px-3 py-1.5 text-sm ${draft.selectedSizes.includes(size) ? 'border-maroon bg-rose-50 text-maroon' : 'border-rose-100 bg-white'}`} type="button" onClick={() => {
                  const selectedSizes = draft.selectedSizes.includes(size) ? draft.selectedSizes.filter((item) => item !== size) : [...draft.selectedSizes, size];
                  setDraft(rebuild(draft, { selectedSizes }));
                }}>{size}</button>
              ))}
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-rose-900/50">Colours</p>
            <p className="mt-1 text-sm text-rose-900/60">Pick every colour this item comes in. Search the list or add a colour that is not shown.</p>
            <div className="mt-2">
              <ColorChoices
                swatches={mergeSwatches(category?.colors || [], draft.extraColors || [], draft.variants || [], COLOR_LIBRARY)}
                selected={draft.selectedColors}
                onToggle={(swatch) => {
                  const extraColors = swatch.custom ? mergeSwatches(draft.extraColors || [], [swatch]) : (draft.extraColors || []);
                  const selectedColors = swatch.custom
                    ? [...new Set([...draft.selectedColors, swatch.color])]
                    : (draft.selectedColors.includes(swatch.color)
                      ? draft.selectedColors.filter((item) => item !== swatch.color)
                      : [...draft.selectedColors, swatch.color]);
                  setDraft(rebuild({ ...draft, extraColors }, { extraColors, selectedColors }));
                }}
              />
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="card p-4 sm:p-5">
            <h3 className="text-lg font-semibold">Price, MRP, stock and staff code</h3>
            <p className="mt-1 text-sm text-rose-900/60">Fill price, MRP, stock, and staff code for every size and colour. The barcode is generated separately and stays unique.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <label className="field">Selling price<input className="input" inputMode="decimal" value={draft.price} onChange={(event) => setShared({ price: event.target.value })} /></label>
              <label className="field">MRP<input className="input" inputMode="decimal" value={draft.mrp} onChange={(event) => setShared({ mrp: event.target.value })} /></label>
              <label className="field">Stock<input className="input" inputMode="numeric" disabled={!stockOn} value={draft.stock} onChange={(event) => setShared({ stock: event.target.value })} /></label>
              <label className="field">Staff code<input className="input tracking-wider" placeholder="Fill every option" value={draft.code || ''} onChange={(event) => setShared({ code: event.target.value })} /></label>
            </div>
            <p className="mt-3 rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-900/70">Changing price, MRP, stock, or staff code here updates every option. You can still change one option below.</p>
            <p className="mt-4 text-sm text-rose-900/60">{draft.variants.length} size and colour combination{draft.variants.length === 1 ? '' : 's'} will be saved.</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {draft.variants.map((variant, index) => (
                <article className="rounded-2xl border border-rose-100 p-3" key={`${variant.size}-${variant.color}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong>{variant.size} · {variant.color}</strong>
                      <p className="text-xs text-rose-900/50">Price, MRP, stock, and staff code for this size and colour</p>
                    </div>
                    <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: variant.hex }} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
                    <label className="field">Price<input className="input" inputMode="decimal" value={variant.price} onChange={(event) => {
                      setDraft({ ...draft, variants: draft.variants.map((item, itemIndex) => itemIndex === index ? { ...item, price: event.target.value } : item) });
                    }} /></label>
                    <label className="field">MRP<input className="input" inputMode="decimal" value={variant.mrp} onChange={(event) => {
                      setDraft({ ...draft, variants: draft.variants.map((item, itemIndex) => itemIndex === index ? { ...item, mrp: event.target.value } : item) });
                    }} /></label>
                    <label className="field">Stock<input className="input" inputMode="numeric" disabled={!stockOn} value={variant.stock} onChange={(event) => {
                      setDraft({ ...draft, variants: draft.variants.map((item, itemIndex) => itemIndex === index ? { ...item, stock: event.target.value } : item) });
                    }} /></label>
                    <label className="field">Staff code<input className="input tracking-wider" required placeholder="Type staff code" value={variant.staffCode || ''} onChange={(event) => {
                      setDraft({ ...draft, variants: draft.variants.map((item, itemIndex) => itemIndex === index ? { ...item, staffCode: event.target.value } : item) });
                    }} /></label>
                  </div>
                  <div className="mt-3 rounded-xl bg-rose-50 px-2 py-2 text-center">
                    {barcodeValue(variant) ? (
                      <>
                        <BarcodeSvg value={barcodeValue(variant)} displayValue={false} height={28} width={1.1} />
                        <p className="mt-1 font-mono text-sm font-semibold tracking-widest">{barcodeValue(variant)}</p>
                      </>
                    ) : (
                      <p className="py-2 text-xs text-rose-900/55">Unique barcode is generated when you save</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {formError && <p className="rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{formError}</p>}
        <div className="sticky bottom-0 z-10 flex flex-wrap gap-2 rounded-2xl border border-rose-100 bg-white/95 p-3 shadow-card">
          {step > 1 && <button className="btn-ghost" type="button" onClick={() => goTo(step - 1)}>Back</button>}
          {step < 3 ? (
            <button className="btn" type="submit">Continue</button>
          ) : (
            <BusyButton busy={busy} className="btn" type="submit">{busy ? 'Saving…' : (editingExisting ? 'Save changes' : 'Save product')}</BusyButton>
          )}
          <Link className="btn-ghost" to="/admin/products">Cancel</Link>
        </div>
      </form>
    </AdminLayout>
  );
}
