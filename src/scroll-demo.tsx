import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { RoundedDrawer, RoundedDrawerProvider, RoundedDrawerTrigger, RoundedDrawerContent, RoundedDrawerHeader,
  RoundedDrawerTitle, RoundedDrawerDescription, RoundedDrawerClose, RoundedDrawerFooter } from 'rounded-drawer';
import 'rounded-drawer/style.css';
import './scroll-demo.css';

// A page that scrolls the document itself: no viewport-height container,
// no overflow on body. Compare how each mode opens a drawer at any offset.
type Mode = 'document' | 'origin' | 'fixed';
const modes: [Mode, string, string][] = [
  ['document', 'documentScroll', 'Anchored at the scroll offset. Under the toolbar, edge effect kept.'],
  ['origin', 'Default', 'Under-toolbar layer pinned to the document origin (needs scrollY = 0).'],
  ['fixed', 'underToolbar off', 'Viewport-contained fixed layer.'],
];
const params = new URLSearchParams(location.search);
const mode: Mode = modes.find(([key]) => key === params.get('mode'))?.[0] ?? 'document';

const swatches = ['#ff6b4a', '#ffb02e', '#3ecf8e', '#2f80ff', '#a259ff', '#ff4d9d'];

function Swatch({ index }: { index: number }) {
  const a = swatches[index % swatches.length], b = swatches[(index + 2) % swatches.length];
  return <div className="swatch" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} aria-hidden="true"/>;
}

function DemoDrawer({ label }: { label: string }) {
  const [open, setOpen] = useState(false);
  const [record, setRecord] = useState<{ opened: number; closed?: number } | null>(null);
  const openedAt = useRef(0);
  useEffect(() => {
    if (open) return;
    if (record && record.closed === undefined) {
      // Read after Base UI restores the page.
      const id = setTimeout(() => setRecord({ opened: openedAt.current, closed: Math.round(scrollY) }), 400);
      return () => clearTimeout(id);
    }
  }, [open, record]);
  return <div className="opener">
    <RoundedDrawer open={open} onOpenChange={next => {
      if (next) {
        openedAt.current = Math.round(scrollY);
        setRecord({ opened: openedAt.current });
      }
      setOpen(next);
    }}>
      <RoundedDrawerTrigger className="open-button">Open drawer · {label}</RoundedDrawerTrigger>
      <RoundedDrawerContent>
        <RoundedDrawerHeader className="drawer-header">
          <RoundedDrawerTitle>{label}</RoundedDrawerTitle>
          <RoundedDrawerDescription>
            Opened at scrollY {record?.opened ?? 0}px in <b>{modes.find(([key]) => key === mode)?.[1]}</b> mode.
            The page behind keeps scrolling natively; close to check that it stays put.
          </RoundedDrawerDescription>
        </RoundedDrawerHeader>
        <RoundedDrawerFooter>
          <RoundedDrawerClose className="confirm-button">Done</RoundedDrawerClose>
        </RoundedDrawerFooter>
      </RoundedDrawerContent>
    </RoundedDrawer>
    {record?.closed !== undefined && <p className={record.closed === record.opened ? 'record ok' : 'record bad'}>
      opened at {record.opened}px, after close {record.closed}px
    </p>}
  </div>;
}

const paragraph = 'Most sites scroll the document itself: blogs, landing pages, shops. Moving that scroll into a viewport-height container changes scroll restoration, anchor links, find in page, pull-to-refresh and the way Safari collapses its toolbar. This page keeps the native scroll and opens the same drawer from anywhere in it.';

function Section({ index, label }: { index: number; label: string }) {
  return <section id={label.toLowerCase()}>
    <h2>{label}</h2>
    <p>{paragraph}</p>
    <Swatch index={index}/>
    <DemoDrawer label={label}/>
    <p>{paragraph}</p>
    <Swatch index={index + 1}/>
    <p>{paragraph}</p>
  </section>;
}

function App() {
  return <RoundedDrawerProvider documentScroll={mode === 'document'} underToolbar={mode !== 'fixed'}>
    <main>
      <header>
        <h1>Native document scrolling</h1>
        <p>Rounded Drawer on a page taller than the viewport, without moving scrolling into an inner container.</p>
        <nav className="modes" aria-label="Mode">
          {modes.map(([key, name, hint]) => <a key={key} href={`?mode=${key}`} aria-current={key === mode ? 'page' : undefined}>
            <b>{name}</b><span>{hint}</span>
          </a>)}
        </nav>
      </header>
      <Section index={0} label="Top"/>
      <Section index={2} label="Middle"/>
      <Section index={4} label="Bottom"/>
      <footer><a href="https://drawer.skywt.net">Original demo</a> · <a href="https://github.com/Skywt2003/rounded-drawer/issues/1">Issue #1</a></footer>
    </main>
  </RoundedDrawerProvider>;
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing demo root element');
createRoot(root).render(<App/>);
