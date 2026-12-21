// Curated set (tree-shaken). Add a name here before using it in a lesson; `npm run check` flags unknown ones.
import {
  Laptop, Smartphone, User, Users, Server, Database, Zap, Rows3, ScrollText, Search, Split, Clock, HardDrive,
  FileText, Braces, Cog, Lock, Network, Cloud, Globe, Waves, Table, Share2, Mail, Shield, Cpu, MemoryStick, Bug,
  UserCog, ChartColumn, Key, Crown, Layers, Inbox, Filter, GitMerge, Hash, ListTree, Columns3, Boxes, Building2,
  Radio, Timer, TriangleAlert, Check, X, Wrench, Package, MessageSquare, Workflow, Box, BookOpen, Terminal, Code,
  Heart, Image, MapPin, Calendar, ShoppingCart, CreditCard, Bell, Archive, Trash2, RefreshCw, Repeat, Eye, Gauge,
  Activity, Flame, Snowflake, Sigma, GitBranch, Merge, FileJson, Binary, Pickaxe, Megaphone, Handshake, Vote, Scale,
  Ticket, Plane, Hotel, Rss, Ghost, Skull, Scissors, Copy, Hourglass, FlaskConical, Microscope, Puzzle, Link, Unlink,
  Play, Pause, RotateCcw, ArrowLeft, ArrowRight, Moon, Sun, Menu, ChevronRight, ChevronDown, Sparkles, Lightbulb,
  CircleAlert, CircleCheck, CircleX, ListChecks, Signal, Map as MapIcon, Route, Notebook, Pencil,
  Calculator, ChevronUp, SquareCheckBig, CircleDot, PencilRuler, PencilLine, ListOrdered, Link2, Dumbbell, Eraser, Target, Star,
} from 'lucide';

export const ICONS = {
  Laptop, Smartphone, User, Users, Server, Database, Zap, Rows3, ScrollText, Search, Split, Clock, HardDrive,
  FileText, Braces, Cog, Lock, Network, Cloud, Globe, Waves, Table, Share2, Mail, Shield, Cpu, MemoryStick, Bug,
  UserCog, ChartColumn, Key, Crown, Layers, Inbox, Filter, GitMerge, Hash, ListTree, Columns3, Boxes, Building2,
  Radio, Timer, TriangleAlert, Check, X, Wrench, Package, MessageSquare, Workflow, Box, BookOpen, Terminal, Code,
  Heart, Image, MapPin, Calendar, ShoppingCart, CreditCard, Bell, Archive, Trash2, RefreshCw, Repeat, Eye, Gauge,
  Activity, Flame, Snowflake, Sigma, GitBranch, Merge, FileJson, Binary, Pickaxe, Megaphone, Handshake, Vote, Scale,
  Ticket, Plane, Hotel, Rss, Ghost, Skull, Scissors, Copy, Hourglass, FlaskConical, Microscope, Puzzle, Link, Unlink,
  Play, Pause, RotateCcw, ArrowLeft, ArrowRight, Moon, Sun, Menu, ChevronRight, ChevronDown, Sparkles, Lightbulb,
  CircleAlert, CircleCheck, CircleX, ListChecks, Signal, Map: MapIcon, Route, Notebook, Pencil,
  Calculator, ChevronUp, SquareCheckBig, CircleDot, PencilRuler, PencilLine, ListOrdered, Link2, Dumbbell, Eraser, Target, Star,
};

// node kinds: default icon + tone. Lessons may override with `icon: '<LucideName>'`.
export const KIND = {
  client: { icon: 'Laptop', tone: 'gray' },
  phone: { icon: 'Smartphone', tone: 'gray' },
  user: { icon: 'User', tone: 'gray' },
  users: { icon: 'Users', tone: 'gray' },
  ops: { icon: 'UserCog', tone: 'gray' },
  server: { icon: 'Server', tone: 'blue' },
  app: { icon: 'Code', tone: 'blue' },
  worker: { icon: 'Cog', tone: 'blue' },
  db: { icon: 'Database', tone: 'violet' },
  cache: { icon: 'Zap', tone: 'amber' },
  index: { icon: 'Search', tone: 'teal' },
  queue: { icon: 'Rows3', tone: 'orange' },
  log: { icon: 'ScrollText', tone: 'orange' },
  stream: { icon: 'Waves', tone: 'orange' },
  lb: { icon: 'Split', tone: 'orange' },
  clock: { icon: 'Clock', tone: 'gray' },
  disk: { icon: 'HardDrive', tone: 'gray' },
  memory: { icon: 'MemoryStick', tone: 'gray' },
  cpu: { icon: 'Cpu', tone: 'gray' },
  file: { icon: 'FileText', tone: 'gray' },
  doc: { icon: 'Braces', tone: 'green' },
  table: { icon: 'Table', tone: 'blue' },
  graph: { icon: 'Share2', tone: 'teal' },
  lock: { icon: 'Lock', tone: 'red' },
  mail: { icon: 'Mail', tone: 'gray' },
  network: { icon: 'Network', tone: 'gray' },
  cloud: { icon: 'Cloud', tone: 'blue' },
  region: { icon: 'Globe', tone: 'teal' },
  chart: { icon: 'ChartColumn', tone: 'green' },
  bug: { icon: 'Bug', tone: 'red' },
  coord: { icon: 'Crown', tone: 'amber' },
  batch: { icon: 'Layers', tone: 'green' },
};

const cache = new Map();

/** Lucide icon as SVG children (24×24 box). Unknown name → throws, so lesson typos surface. */
export function iconSvg(name) {
  let s = cache.get(name);
  if (s) return s;
  const node = ICONS[name];
  if (!node) throw new Error(`Unknown icon "${name}"`);
  s = node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
  cache.set(name, s);
  return s;
}

/** Standalone inline <svg> for HTML UI. */
export const icon = (name, cls = 'ic') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconSvg(name)}</svg>`;
