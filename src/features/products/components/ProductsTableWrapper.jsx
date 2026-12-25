'use client';

import MDEditor from '@uiw/react-md-editor';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';
import Select from 'react-select';

// UI Components
import { PlusIcon, VerticalDotsIcon } from '@/components/icons';
import {
  Button,
  Checkbox,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Pagination,
  Textarea,
} from '@heroui/react';
import { Download, Heart, ImageOff } from 'lucide-react';

// Redux & Utils
import AdminChoiceToggle from '@/components/Common/AdminChoiceToggle';
import BulkPinToPinterestModal from '@/components/Common/BulkPinToPinterestModal';
import { ErrorToast } from '@/components/Common/ErrorToast';
import PinToPinterestModal from '@/components/Common/PinToPinterestModal';
import ProductFlagToggle from '@/components/Common/ProductFlagToggle';
import { SuccessToast } from '@/components/Common/SuccessToast';
import {
  useGetPublicProductCategoriesQuery,
  useGetPublicProductSubCategoriesQuery,
} from '@/lib/redux/admin/categoryAndSubcategory/categoryAndSubcategorySlice';
import { slugify } from '@/utils/functions/page';
import PublishScheduleModal, {
  prettyTime,
  sendPublishing,
  warnNoFiles,
} from './PublishScheduleModal';
import {
  MAX_SELECT_ALL,
  PER_PAGE_OPTIONS,
  PUBLISH_BATCH,
} from './productListPaging';

// The selection outlives the component. Next keys a page segment by its search
// params, so every page/filter change REMOUNTS this grid — selection kept in
// useState alone was wiped by each click on the pager, which made picking
// designs across pages impossible. Module scope survives client navigations
// (including a trip to the edit form and back) and resets on a full reload.
let persistedSelection = new Set();

const authToken = () =>
  document.cookie
    .split('; ')
    .find((row) => row.startsWith('token='))
    ?.split('=')[1];

const apiBase = () =>
  process.env.NEXT_PUBLIC_BASE_API_URL_PROD ||
  process.env.NEXT_PUBLIC_BASE_API_URL;

const chunk = (list, size) => {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
};

// Publish state. Kept out of the component so the option objects keep their
// identity across renders — react-select compares by reference.
const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'scheduled', label: 'Scheduled' },
];

const TIER_OPTIONS = [
  { value: 'free', label: 'Free' },
  { value: 'premium', label: 'Premium' },
];

// Keys of the API's LISTING_SORTS. No value = the default (newest first).
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'most-downloaded', label: 'Most downloaded' },
  { value: 'popular', label: 'Popular (15 days)' },
  { value: 'most-favourited', label: 'Most favourited' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
];

// React-Select Custom Styles
const customSelectStyles = {
  control: (base) => ({
    ...base,
    minHeight: '40px',
    borderRadius: '12px',
    borderColor: '#e5e7eb',
    fontSize: '0.875rem',
    boxShadow: 'none',
    '&:hover': { borderColor: '#d1d5db' },
  }),
  menu: (base) => ({ ...base, zIndex: 50, fontSize: '0.875rem' }),
};

export default function ProductsTableWrapper({ initialData = [], pagination }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedKeys, setSelectedKeys] = useState(() => persistedSelection);
  useEffect(() => {
    persistedSelection = selectedKeys;
  }, [selectedKeys]);
  // Last card ticked without Shift: the anchor for a Shift+click range.
  const lastToggledRef = useRef(null);
  const shiftHeldRef = useRef(false);
  const [selectAllProgress, setSelectAllProgress] = useState(null);
  // Card the admin just came back to from the edit form (#p-<id>).
  const [focusId, setFocusId] = useState(null);
  // Drives the pending state for every filter navigation on this page.
  const [isPending, startTransition] = useTransition();
  const [isCreatingBundle, setIsCreatingBundle] = useState(false);
  const [isUpdatingChoice, setIsUpdatingChoice] = useState(false);

  // Pinterest. One modal instance for the whole grid, keyed by which product's
  // "Pin to Pinterest" was clicked — mounting a modal per card would be a few
  // hundred idle modals on a full page.
  const [pinProductId, setPinProductId] = useState(null);
  const [isBulkPinOpen, setIsBulkPinOpen] = useState(false);

  // Publishing: ids being scheduled (modal open while non-null) + busy flag
  // for Publish now / Cancel schedule.
  const [scheduleIds, setScheduleIds] = useState(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Bundle Modal State
  const [isBundleModalOpen, setIsBundleModalOpen] = useState(false);
  const [bundleName, setBundleName] = useState('');
  const [bundleImage, setBundleImage] = useState(null);
  const [bundleImagePreview, setBundleImagePreview] = useState('');
  const [bundleSlug, setBundleSlug] = useState('');
  const [bundleDescription, setBundleDescription] = useState('');
  const [bundleMetaTitle, setBundleMetaTitle] = useState('');
  const [bundleMetaDescription, setBundleMetaDescription] = useState('');

  // --- API Hooks ---
  const { data: categoryData } = useGetPublicProductCategoriesQuery();
  const { data: subCategoryData } = useGetPublicProductSubCategoriesQuery();

  const [searchValue, setSearchValue] = useState(
    searchParams.get('search') || '',
  );

  // Sync local state when URL changes
  useEffect(() => {
    setSearchValue(searchParams.get('search') || '');
  }, [searchParams]);

  const categoryOptions = useMemo(() => {
    return (categoryData?.data || []).map((cat) => ({
      label: cat.name,
      value: cat._id,
    }));
  }, [categoryData]);

  const selectedCategoryId = searchParams.get('category');
  const selectedSubCategoryId = searchParams.get('sub_category');
  const selectedStatus = searchParams.get('status') || '';
  const activeStatusOption =
    STATUS_OPTIONS.find((o) => o.value === selectedStatus) || null;
  const selectedTier = searchParams.get('tier') || '';
  const activeTierOption =
    TIER_OPTIONS.find((o) => o.value === selectedTier) || null;
  const selectedSort = searchParams.get('sort') || '';
  const activeSortOption =
    SORT_OPTIONS.find((o) => o.value === selectedSort) || null;

  const subCategoryOptions = useMemo(() => {
    if (!selectedCategoryId) return [];
    return (subCategoryData?.data || [])
      .filter((sub) => {
        const subCatId =
          typeof sub.category === 'object' ? sub.category?._id : sub.category;
        return subCatId === selectedCategoryId;
      })
      .map((sub) => ({
        label: sub.name,
        value: sub._id,
      }));
  }, [subCategoryData, selectedCategoryId]);

  const activeCategoryOption =
    categoryOptions.find((c) => c.value === selectedCategoryId) || null;
  const activeSubCategoryOption =
    subCategoryOptions.find((s) => s.value === selectedSubCategoryId) || null;

  // Selection is a plain Set of product ids. It spans pages and filters: ids
  // picked on page 2 stay picked while the admin moves on to page 3.
  const selectedIds = useMemo(() => Array.from(selectedKeys), [selectedKeys]);
  const selectedOffPage = useMemo(() => {
    const onPage = new Set(initialData.map((p) => p._id));
    return selectedIds.filter((id) => !onPage.has(id)).length;
  }, [selectedIds, initialData]);

  // Shift+click ticks (or unticks) every card between the last one clicked
  // and this one, on the current page.
  const toggleSelect = useCallback(
    (id) => {
      // Read the refs NOW: the updater below runs later (and twice under
      // StrictMode), by which time lastToggledRef already points at `id`.
      const anchor = lastToggledRef.current;
      const shift = shiftHeldRef.current;
      shiftHeldRef.current = false;
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        const turnOn = !prev.has(id);
        const from = initialData.findIndex((p) => p._id === anchor);
        const to = initialData.findIndex((p) => p._id === id);
        if (shift && from !== -1 && to !== -1) {
          const [a, b] = from < to ? [from, to] : [to, from];
          initialData.slice(a, b + 1).forEach((p) => {
            if (turnOn) next.add(p._id);
            else next.delete(p._id);
          });
        } else if (turnOn) next.add(id);
        else next.delete(id);
        return next;
      });
      lastToggledRef.current = id;
    },
    [initialData],
  );

  // Adds this page to the selection (never drops what other pages hold).
  const selectAllOnPage = useCallback(() => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      initialData.forEach((p) => next.add(p._id));
      return next;
    });
  }, [initialData]);

  const deselectPage = useCallback(() => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      initialData.forEach((p) => next.delete(p._id));
      return next;
    });
  }, [initialData]);

  const clearSelection = useCallback(() => setSelectedKeys(new Set()), []);

  // Every design matching the current search + filters, across all pages.
  // Reads the very same list endpoint the grid uses (100 per request, the API
  // cap), so "matching" means exactly what the pages show — no second filter
  // implementation on the server to drift out of step with this one.
  const selectAllMatching = useCallback(async () => {
    const total = pagination?.total || 0;
    if (!total) return;
    if (total > MAX_SELECT_ALL) {
      ErrorToast(
        'Too many designs',
        `${total.toLocaleString()} match. Narrow the filter to ${MAX_SELECT_ALL.toLocaleString()} or fewer first.`,
        5000,
      );
      return;
    }
    const pages = Math.ceil(total / 100);
    const ids = [];
    setSelectAllProgress({ done: 0, pages });
    try {
      for (let page = 1; page <= pages; page++) {
        const qs = new URLSearchParams({ page: String(page), limit: '100', includeHidden: '1' });
        ['search', 'category', 'sub_category', 'status', 'tier'].forEach((key) => {
          const v = searchParams.get(key);
          if (v) qs.set(key, v);
        });
        const res = await fetch(`${apiBase()}/public/product?${qs}`, {
          headers: { Authorization: `Bearer ${authToken()}` },
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const rows = json?.data?.data ?? [];
        rows.forEach((p) => ids.push(p._id));
        setSelectAllProgress({ done: page, pages });
        if (rows.length < 100) break;
      }
      setSelectedKeys((prev) => new Set([...prev, ...ids]));
      SuccessToast('Selected', `${ids.length.toLocaleString()} designs selected`, 3000);
    } catch (err) {
      ErrorToast('Could not select all', err.message, 4000);
    } finally {
      setSelectAllProgress(null);
    }
  }, [pagination?.total, searchParams]);

  // Back from the edit form: scroll to the card that was edited and mark it.
  useEffect(() => {
    const m = window.location.hash.match(/^#p-([a-f0-9]{24})$/i);
    if (!m) return;
    const el = document.getElementById(`p-${m[1]}`);
    if (!el) return;
    setFocusId(m[1]);
    el.scrollIntoView({ block: 'center' });
    const t = setTimeout(() => setFocusId(null), 4000);
    return () => clearTimeout(t);
  }, [initialData]);

  // A bulk action can empty the page being looked at (publishing everything
  // on the last page of "Inactive"). Step back to the new last page instead
  // of showing "No products found" while results still exist.
  useEffect(() => {
    const page = pagination?.page || 1;
    if (initialData.length === 0 && page > 1 && (pagination?.total || 0) > 0) {
      const params = new URLSearchParams(searchParams.toString());
      params.set('page', String(Math.max(1, pagination.totalPages || 1)));
      router.replace(`?${params.toString()}`);
    }
  }, [initialData.length, pagination, searchParams, router]);

  // --- URL Update Logic ---
  // Every filter here is a URL parameter read by a server component, so each
  // change is a server round-trip. Wrapped in a transition so React reports it
  // as pending: without that the page shows the OLD results, unchanged and
  // undimmed, for the whole second-plus it takes — indistinguishable from a
  // click that did nothing.
  //
  // The app's NProgress bar cannot cover this: it starts on anchor clicks only,
  // and its pushState proxy calls NProgress.done() — so a router.push like this
  // one actively FINISHES the bar instead of starting it.
  const updateURL = useCallback(
    (updates) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(updates).forEach(([key, value]) => {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      });

      if ('category' in updates) {
        params.delete('sub_category');
      }

      params.set('page', '1');
      startTransition(() => {
        router.push(`?${params.toString()}`);
      });
    },
    [searchParams, router],
  );

  // --- Handlers ---
  // Typing only updates local state. Pushing per keystroke meant "flower" cost
  // six navigations and six product queries, each landing out of order — the
  // single biggest reason this page felt slow.
  const onSearchChange = useCallback((val) => setSearchValue(val), []);

  // One navigation per pause in typing. The guard matters: without it this
  // fires on mount and on every arrival from the URL-sync effect below,
  // re-pushing the search that is already in the address bar.
  useEffect(() => {
    const current = searchParams.get('search') || '';
    const next = searchValue.trim();
    if (next === current) return;
    const t = setTimeout(() => updateURL({ search: next }), 400);
    return () => clearTimeout(t);
  }, [searchValue, searchParams, updateURL]);

  const onSearchClear = useCallback(() => {
    setSearchValue('');
    updateURL({ search: '' });
  }, [updateURL]);

  const onCategoryChange = useCallback(
    (option) => {
      updateURL({ category: option?.value || '' });
    },
    [updateURL],
  );

  const onSubCategoryChange = useCallback(
    (option) => {
      updateURL({ sub_category: option?.value || '' });
    },
    [updateURL],
  );

  // Clearing the select (the × in react-select) drops the param entirely, which
  // is what shows active and inactive together again.
  const onStatusChange = useCallback(
    (option) => {
      updateURL({ status: option?.value || '' });
    },
    [updateURL],
  );

  // Clears filters, keeps the page size.
  const handleClearAllFilters = useCallback(() => {
    setSearchValue('');
    const perPage = searchParams.get('per_page');
    startTransition(() => {
      router.push(`?page=1${perPage ? `&per_page=${perPage}` : ''}`);
    });
  }, [router, searchParams]);

  const onPageChange = useCallback(
    (newPage) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('page', newPage.toString());
      startTransition(() => {
        router.push(`?${params.toString()}`);
      });
    },
    [searchParams, router],
  );

  // Changing the page size keeps the first design on screen in view: page 3
  // of 10s (designs 21–30) becomes page 1 of 50s, not page 3 of 50s.
  const onPerPageChange = useCallback(
    (e) => {
      const size = Number(e.target.value);
      const params = new URLSearchParams(searchParams.toString());
      const firstIndex = ((pagination?.page || 1) - 1) * (pagination?.limit || 10);
      params.set('per_page', String(size));
      params.set('page', String(Math.floor(firstIndex / size) + 1));
      startTransition(() => {
        router.push(`?${params.toString()}`);
      });
    },
    [searchParams, router, pagination?.page, pagination?.limit],
  );

  // --- Bundle Image Handler ---
  const handleBundleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        ErrorToast('Error', 'Please select a valid image file', 3000);
        return;
      }
      setBundleImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setBundleImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // --- Open Bundle Modal ---
  const handleOpenBundleModal = () => {
    if (selectedIds.length === 0) {
      ErrorToast('Error', 'Please select at least one product', 3000);
      return;
    }
    setIsBundleModalOpen(true);
  };

  // Update bundleName handler. Currently unwired — the bundle modal sets the
  // name and slug inline.
  const _handleBundleNameChange = (value) => {
    setBundleName(value);
    // Auto-generate slug using slugify
    setBundleSlug(slugify(value, { lower: true, strict: true }));
  };

  const handleCloseBundleModal = () => {
    setIsBundleModalOpen(false);
    setBundleName('');
    setBundleImage(null);
    setBundleImagePreview('');
    setBundleSlug('');
    setBundleDescription('');
    setBundleMetaTitle('');
    setBundleMetaDescription('');
  };

  const handleSubmitBundle = async () => {
    if (!bundleName.trim() || !bundleSlug)
      return ErrorToast('Error', 'Required fields missing', 3000);
    setIsCreatingBundle(true);
    try {
      const token = document.cookie
        .split('; ')
        .find((row) => row.startsWith('token='))
        ?.split('=')[1];
      const apiUrl =
        process.env.NEXT_PUBLIC_BASE_API_URL_PROD ||
        process.env.NEXT_PUBLIC_BASE_API_URL;
      const formData = new FormData();
      formData.append('name', bundleName.trim());
      formData.append('productIds', JSON.stringify(selectedIds));
      formData.append('slug', bundleSlug);
      formData.append('description', bundleDescription || '');
      formData.append('meta_title', bundleMetaTitle || '');
      formData.append('meta_description', bundleMetaDescription || '');
      if (bundleImage) formData.append('image', bundleImage);

      const res = await fetch(`${apiUrl}/admin/bundle-product`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.ok) {
        SuccessToast('Success', 'Bundle created successfully', 3000);
        handleCloseBundleModal();
        setSelectedKeys(new Set([]));
        router.push('/admin/bundle-products');
        router.refresh();
      }
    } catch {
      ErrorToast('Error', 'Something went wrong', 3000);
    } finally {
      setIsCreatingBundle(false);
    }
  };

  const handleSetAdminChoice = async (status) => {
    if (selectedIds.length === 0) return;
    setIsUpdatingChoice(true);
    try {
      const token = document.cookie
        .split('; ')
        .find((row) => row.startsWith('token='))
        ?.split('=')[1];
      const apiUrl =
        process.env.NEXT_PUBLIC_BASE_API_URL_PROD ||
        process.env.NEXT_PUBLIC_BASE_API_URL;

      const res = await fetch(`${apiUrl}/admin/embroidize-choice/create`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ productIds: selectedIds, status }),
      });

      if (res.ok) {
        SuccessToast(
          'Success',
          `Admin Choice ${status ? 'Added' : 'Removed'}`,
          3000,
        );
        startTransition(() => {
          setSelectedKeys(new Set([]));
          router.refresh();
        });
      }
    } catch {
      ErrorToast('Error', 'Update failed', 3000);
    } finally {
      setIsUpdatingChoice(false);
    }
  };

  // Publish now / cancel schedule for one design or the selection.
  const runPublishing = useCallback(
    async (action, ids) => {
      if (!ids?.length) return;
      setIsPublishing(true);
      try {
        // The endpoint takes at most PUBLISH_BATCH ids per call, so a big
        // selection goes in batches. A failure stops the run; batches already
        // sent stay done, and the toast says how far it got.
        const batches = chunk(ids, PUBLISH_BATCH);
        const noFiles = [];
        let last = null;
        for (let i = 0; i < batches.length; i++) {
          try {
            last = await sendPublishing({ ids: batches[i], action });
          } catch (err) {
            throw new Error(
              i === 0
                ? err.message
                : `${err.message} — stopped after ${(i * PUBLISH_BATCH).toLocaleString()} of ${ids.length.toLocaleString()} designs`,
            );
          }
          noFiles.push(...(last?.data?.noFiles || []));
        }
        SuccessToast(
          'Done',
          batches.length > 1
            ? `${ids.length.toLocaleString()} designs processed in ${batches.length} batches`
            : last?.message,
          3000,
        );
        warnNoFiles(noFiles);
        startTransition(() => {
          setSelectedKeys(new Set([]));
          router.refresh();
        });
      } catch (err) {
        ErrorToast('Error', err.message, 4000);
      } finally {
        setIsPublishing(false);
      }
    },
    [router],
  );

  // Bulk Free/Premium, move, delete → POST /admin/products/bulk, in batches
  // of PUBLISH_BATCH (the endpoint's cap too). Stops at the first failure and
  // says how far it got; finished batches stay done.
  const [bulkBusy, setBulkBusy] = useState(null); // { label, done, total }
  const [isMoveOpen, setIsMoveOpen] = useState(false);
  const [moveCategory, setMoveCategory] = useState(null);
  const [moveSubCategory, setMoveSubCategory] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // ids to delete
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const runBulk = useCallback(
    async (ids, body, label) => {
      if (!ids?.length) return false;
      const batches = chunk(ids, PUBLISH_BATCH);
      setBulkBusy({ label, done: 0, total: ids.length });
      let done = 0;
      let failedCount = 0;
      try {
        for (const batch of batches) {
          const res = await fetch(`${apiBase()}/admin/products/bulk`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${authToken()}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ ids: batch, ...body }),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(
              `${json.message || `HTTP ${res.status}`}${done ? ` — stopped after ${done.toLocaleString()} of ${ids.length.toLocaleString()}` : ''}`,
            );
          }
          failedCount += json?.data?.failed?.length || 0;
          done += batch.length;
          setBulkBusy({ label, done, total: ids.length });
        }
        if (failedCount) {
          ErrorToast('Some failed', `${failedCount} design(s) could not be processed.`, 6000);
        } else {
          SuccessToast('Done', `${label}: ${ids.length.toLocaleString()} design(s)`, 3000);
        }
        return true;
      } catch (err) {
        ErrorToast('Error', err.message, 6000);
        return false;
      } finally {
        setBulkBusy(null);
        startTransition(() => {
          router.refresh();
        });
      }
    },
    [router],
  );

  const runTier = useCallback(
    async (isFree) => {
      if (await runBulk(selectedIds, { action: 'tier', isFree }, isFree ? 'Set Free' : 'Set Premium'))
        setSelectedKeys(new Set());
    },
    [runBulk, selectedIds],
  );

  const moveSubOptions = useMemo(() => {
    if (!moveCategory) return [];
    return (subCategoryData?.data || [])
      .filter((sub) => {
        const id = typeof sub.category === 'object' ? sub.category?._id : sub.category;
        return id === moveCategory.value;
      })
      .map((sub) => ({ label: sub.name, value: sub._id }));
  }, [subCategoryData, moveCategory]);

  const closeMove = () => {
    setIsMoveOpen(false);
    setMoveCategory(null);
    setMoveSubCategory(null);
  };

  const submitMove = async () => {
    if (!moveCategory) return ErrorToast('Error', 'Choose a category', 3000);
    const ok = await runBulk(
      selectedIds,
      {
        action: 'move',
        category: moveCategory.value,
        sub_category: moveSubCategory?.value || undefined,
      },
      `Moved to ${moveCategory.label}${moveSubCategory ? ` › ${moveSubCategory.label}` : ''}`,
    );
    if (ok) {
      setSelectedKeys(new Set());
      closeMove();
    }
  };

  const closeDelete = () => {
    setDeleteTarget(null);
    setDeleteConfirmText('');
  };

  const submitDelete = async () => {
    const ids = deleteTarget || [];
    const ok = await runBulk(ids, { action: 'delete', confirm: 'DELETE' }, 'Deleted');
    if (ok) {
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.delete(id));
        return next;
      });
      closeDelete();
    }
  };

  const renderProductCard = useCallback(
    (product, isSelected) => {
      const slug = product.slug;
      const imageUrl = product?.image?.url;
      // Carries the current filters + page so Save/Cancel come back here.
      const editHref = `/admin/add-products?productId=${product._id}&returnTo=${encodeURIComponent(searchParams.toString())}`;
      const isFocused = focusId === product._id;
      const downloadCount = product.downloadCount ?? 0;
      const favoriteCount = product.favoriteCount ?? 0;

      return (
        <div
          key={product._id}
          id={`p-${product._id}`}
          className={`group relative flex scroll-mt-24 flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition-shadow hover:shadow-md ${
            isSelected ? 'border-black ring-1 ring-black' : 'border-gray-100'
          } ${isFocused ? 'ring-4 ring-gray-400' : ''}`}
        >
          {/* ── Image + overlays ── */}
          <div className='relative aspect-[16/10] overflow-hidden bg-gray-50'>
            {/* Selection checkbox. The capture handler notes Shift before the
                checkbox reports the change, for range selection. */}
            <div
              className='absolute left-2 top-2 z-10 rounded-md bg-white/95 p-0.5 shadow-sm backdrop-blur-sm'
              onClickCapture={(e) => {
                shiftHeldRef.current = e.shiftKey;
              }}
              onKeyDownCapture={(e) => {
                shiftHeldRef.current = e.shiftKey;
              }}
            >
              <Checkbox
                size='sm'
                isSelected={isSelected}
                onValueChange={() => toggleSelect(product._id)}
                aria-label={`Select ${product.name}`}
              />
            </div>

            {/* Admin Choice star toggle (renders only for admins) */}
            <div className='absolute right-2 top-2 z-10'>
              <AdminChoiceToggle
                productId={product._id}
                initialStatus={product.isAdminChoice}
              />
            </div>

            <Link
              href={slug ? `/product/${slug}` : '#'}
              target={slug ? '_blank' : undefined}
              rel='noopener noreferrer'
              className='block h-full w-full'
              title={slug ? 'Open product page' : undefined}
            >
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt={product.name || 'design'}
                  className='h-full w-full object-cover transition-transform duration-300 group-hover:scale-105'
                />
              ) : (
                <div className='flex h-full w-full items-center justify-center text-gray-300'>
                  <ImageOff size={48} />
                </div>
              )}
            </Link>
          </div>

          {/* ── Body ── */}
          <div className='flex flex-1 flex-col gap-2 p-3'>
            <div className='flex items-start justify-between gap-2'>
              <Link
                href={slug ? `/product/${slug}` : '#'}
                target={slug ? '_blank' : undefined}
                rel='noopener noreferrer'
                className='line-clamp-2 text-sm font-semibold leading-snug hover:underline'
              >
                {product.name || '—'}
              </Link>
            </div>

            <div className='text-xs text-gray-700 space-y-0.5'>
              <p className='flex gap-1'>
                <span className='text-gray-400 shrink-0'>Category:</span>
                <span className='font-medium line-clamp-1'>
                  {product.category?.name || '—'}
                </span>
              </p>
              <p className='flex gap-1'>
                <span className='text-gray-400 shrink-0'>Subcategory:</span>
                <span className='font-medium line-clamp-1'>
                  {product.sub_category?.name || '—'}
                </span>
              </p>
            </div>

            {/* Stats row: downloads + favourites (compact) */}
            <div className='grid grid-cols-2 gap-1.5'>
              <div
                className='flex items-center justify-center gap-1 rounded-md bg-gradient-to-br from-gray-900 to-gray-700 text-white py-1'
                title={`${downloadCount} downloads`}
              >
                <Download size={12} />
                <span className='text-xs font-bold leading-none'>
                  {downloadCount}
                </span>
              </div>
              <div
                className='flex items-center justify-center gap-1 rounded-md border border-gray-300 py-1'
                title={`${favoriteCount} favourites`}
              >
                <Heart size={12} className='fill-gray-900 text-gray-900' />
                <span className='text-xs font-bold leading-none'>
                  {favoriteCount}
                </span>
              </div>
            </div>

            <div className='flex items-center justify-between text-xs'>
              <span className='font-semibold text-gray-900'>
                {product.serial_no != null && (
                  <span className='shrink-0 font-mono text-[11px] text-gray-400'>
                    #{product.serial_no}
                  </span>
                )}
              </span>
              <span className='text-gray-950'>
                SKU: {product.sku_code || '—'}
              </span>
            </div>

            {/* Tier + Status toggles */}
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <ProductFlagToggle
                productId={product._id}
                field='isFree'
                initialValue={product.isFree === true}
                onConfig={{
                  label: 'Free',
                  className:
                    'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100',
                }}
                offConfig={{
                  label: 'Premium',
                  className: 'bg-gray-900 text-white hover:bg-gray-700',
                }}
                messages={{ on: 'Marked as Free', off: 'Marked as Premium' }}
              />
              <ProductFlagToggle
                productId={product._id}
                field='isActive'
                initialValue={product.isActive !== false}
                onConfig={{
                  label: 'Active',
                  className:
                    'bg-emerald-100 text-emerald-700 hover:bg-emerald-200',
                }}
                offConfig={{
                  label: 'Inactive',
                  className: 'bg-red-100 text-red-700 hover:bg-red-200',
                }}
                messages={{
                  on: 'Product activated',
                  off: 'Product deactivated',
                }}
              />
            </div>

            {/* Publish date / schedule */}
            {product.isActive === false && product.publishAt ? (
              <p className='rounded-md border border-dashed border-gray-400 px-2 py-1 text-center text-[11px] font-semibold text-gray-800'>
                {new Date(product.publishAt).getTime() < Date.now() - 2 * 60 * 1000
                  ? 'Overdue — no design files?'
                  : `Scheduled · ${prettyTime(product.publishAt)}`}
              </p>
            ) : product.isActive !== false && product.publishedAt ? (
              <p className='text-center text-[11px] text-gray-500'>
                Live since{' '}
                {new Date(product.publishedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            ) : null}

            {/* Actions */}
            <div className='mt-auto flex items-center gap-2 pt-1'>
              <Button
                size='sm'
                variant='flat'
                className='flex-1'
                onPress={() => router.push(editHref)}
              >
                Edit
              </Button>
              <Dropdown>
                <DropdownTrigger>
                  <Button isIconOnly size='sm' variant='light'>
                    <VerticalDotsIcon className='text-default-300' />
                  </Button>
                </DropdownTrigger>
                <DropdownMenu aria-label='Product actions'>
                  <DropdownItem
                    key='edit'
                    onPress={() => router.push(editHref)}
                  >
                    Edit
                  </DropdownItem>
                  {product.isActive === false && (
                    <DropdownItem
                      key='publish-now'
                      onPress={() => runPublishing('publish', [product._id])}
                    >
                      Publish now
                    </DropdownItem>
                  )}
                  {product.isActive === false && (
                    <DropdownItem
                      key='schedule'
                      onPress={() => setScheduleIds([product._id])}
                    >
                      {product.publishAt ? 'Change schedule' : 'Schedule publish'}
                    </DropdownItem>
                  )}
                  {product.isActive === false && product.publishAt && (
                    <DropdownItem
                      key='cancel-schedule'
                      onPress={() => runPublishing('cancel', [product._id])}
                    >
                      Cancel schedule
                    </DropdownItem>
                  )}
                  <DropdownItem
                    key='pin'
                    onPress={() => setPinProductId(product._id)}
                  >
                    Pin to Pinterest
                  </DropdownItem>
                  <DropdownItem
                    key='delete'
                    className='text-danger'
                    color='danger'
                    onPress={() => setDeleteTarget([product._id])}
                  >
                    Delete
                  </DropdownItem>
                </DropdownMenu>
              </Dropdown>
            </div>
          </div>
        </div>
      );
    },
    [
      setDeleteTarget,
      router,
      toggleSelect,
      setPinProductId,
      runPublishing,
      searchParams,
      focusId,
    ],
  );

  const topContent = useMemo(
    () => (
      <div className='flex flex-col gap-4 mb-4'>
        <div className='flex flex-wrap gap-3 items-end justify-start relative'>
          {/* Search Input */}
          <Input
            isClearable
            className='w-full sm:max-w-[30%]'
            placeholder='Search name...'
            value={searchValue}
            onValueChange={onSearchChange}
            onClear={onSearchClear}
          />

          {/* Category Select */}
          <div className='w-full sm:max-w-[20%]'>
            <Select
              instanceId='category-select'
              placeholder='Category'
              options={categoryOptions}
              value={activeCategoryOption}
              onChange={onCategoryChange}
              styles={customSelectStyles}
            />
          </div>

          {/* Sub-Category Select */}
          <div className='w-full sm:max-w-[20%]'>
            <Select
              instanceId='sub-category-select'
              placeholder='Sub-Category'
              isDisabled={
                !selectedCategoryId || subCategoryOptions.length === 0
              }
              options={subCategoryOptions}
              value={activeSubCategoryOption}
              onChange={onSubCategoryChange}
              styles={customSelectStyles}
              noOptionsMessage={() =>
                selectedCategoryId
                  ? 'No sub-categories found'
                  : 'Select a category first'
              }
            />
          </div>

          {/* Status (publish state) */}
          <div className='w-full sm:max-w-[15%]'>
            <Select
              instanceId='status-select'
              placeholder='Status'
              isClearable
              options={STATUS_OPTIONS}
              value={activeStatusOption}
              onChange={onStatusChange}
              styles={customSelectStyles}
            />
          </div>

          {/* Tier (Free / Premium) */}
          <div className='w-full sm:max-w-[12%]'>
            <Select
              instanceId='tier-select'
              placeholder='Tier'
              isClearable
              options={TIER_OPTIONS}
              value={activeTierOption}
              onChange={(o) => updateURL({ tier: o?.value || '' })}
              styles={customSelectStyles}
            />
          </div>

          {/* Sort */}
          <div className='w-full sm:max-w-[16%]'>
            <Select
              instanceId='sort-select'
              placeholder='Sort: Newest'
              isClearable
              options={SORT_OPTIONS}
              value={activeSortOption}
              onChange={(o) => updateURL({ sort: o?.value || '' })}
              styles={customSelectStyles}
            />
          </div>

          {/* Pending marker. Each filter is a server round-trip, so without a
              visible sign the page looks like it ignored the click. */}
          {isPending && (
            <div
              className='flex items-center gap-2 self-center text-xs font-medium text-gray-500'
              role='status'
              aria-live='polite'
            >
              <span className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900' />
              Updating…
            </div>
          )}

          {/* Clear All Button */}
          {(searchValue ||
            selectedCategoryId ||
            selectedSubCategoryId ||
            selectedStatus ||
            selectedTier ||
            selectedSort) && (
            <button
              className='text-red-500 hover:text-red-700 font-bold ml-2 self-center'
              onClick={handleClearAllFilters}
              title='Clear all filters'
            >
              ✕
            </button>
          )}
        </div>

        {/* Action Buttons when items are selected */}
        {selectedIds.length > 0 && (
          <div className='flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200'>
            <span className='text-sm font-medium text-blue-700'>
              {selectedIds.length.toLocaleString()} item
              {selectedIds.length > 1 ? 's' : ''} selected
              {selectedOffPage > 0 && (
                <span className='font-normal'>
                  {' '}
                  ({selectedOffPage.toLocaleString()} on other pages)
                </span>
              )}
            </span>
            <div className='flex flex-wrap gap-2 ml-auto'>
              <Button
                size='sm'
                color='primary'
                onPress={() => setIsBundleModalOpen(true)}
              >
                Create Bundle
              </Button>
              <Button
                size='sm'
                color='primary'
                isLoading={isUpdatingChoice}
                onPress={() => handleSetAdminChoice(true)}
              >
                Add Choice
              </Button>
              <Button
                size='sm'
                variant='flat'
                color='danger'
                isLoading={isUpdatingChoice}
                onPress={() => handleSetAdminChoice(false)}
              >
                Remove Choice
              </Button>
              <Button
                size='sm'
                variant='flat'
                startContent={<i className='ri-pinterest-fill' />}
                onPress={() => setIsBulkPinOpen(true)}
              >
                Pin to Pinterest
              </Button>
              <Button
                size='sm'
                className='bg-gray-900 text-white'
                isLoading={isPublishing}
                onPress={() => runPublishing('publish', selectedIds)}
              >
                Publish now
              </Button>
              <Button
                size='sm'
                variant='bordered'
                onPress={() =>
                  selectedIds.length > PUBLISH_BATCH
                    ? ErrorToast(
                        'Too many for one schedule',
                        `Schedule up to ${PUBLISH_BATCH} designs at a time (${selectedIds.length.toLocaleString()} selected).`,
                        5000,
                      )
                    : setScheduleIds(selectedIds)
                }
              >
                Schedule…
              </Button>
              <Button
                size='sm'
                variant='light'
                isLoading={isPublishing}
                onPress={() => runPublishing('cancel', selectedIds)}
              >
                Cancel schedule
              </Button>
              <span className='mx-1 hidden h-6 w-px self-center bg-blue-200 sm:block' />
              <Button
                size='sm'
                variant='bordered'
                isDisabled={!!bulkBusy}
                onPress={() => runTier(true)}
              >
                Set Free
              </Button>
              <Button
                size='sm'
                variant='bordered'
                isDisabled={!!bulkBusy}
                onPress={() => runTier(false)}
              >
                Set Premium
              </Button>
              <Button
                size='sm'
                variant='bordered'
                isDisabled={!!bulkBusy}
                onPress={() => setIsMoveOpen(true)}
              >
                Move to…
              </Button>
              <Button
                size='sm'
                variant='flat'
                color='danger'
                isDisabled={!!bulkBusy}
                onPress={() => setDeleteTarget(selectedIds)}
              >
                Delete…
              </Button>
            </div>
          </div>
        )}

        {/* Progress for a long bulk run */}
        {bulkBusy && (
          <div
            className='flex items-center gap-2 text-xs font-medium text-gray-600'
            role='status'
            aria-live='polite'
          >
            <span className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900' />
            {bulkBusy.label}… {bulkBusy.done.toLocaleString()} /{' '}
            {bulkBusy.total.toLocaleString()} — keep this tab open
          </div>
        )}
      </div>
    ),
    [
      searchValue,
      categoryOptions,
      subCategoryOptions,
      activeCategoryOption,
      activeSubCategoryOption,
      selectedCategoryId,
      selectedSubCategoryId,
      selectedStatus,
      activeStatusOption,
      selectedTier,
      activeTierOption,
      selectedSort,
      activeSortOption,
      updateURL,
      isPending,
      selectedIds.length,
      onSearchChange,
      onSearchClear,
      onCategoryChange,
      onSubCategoryChange,
      onStatusChange,
      handleClearAllFilters,
      handleOpenBundleModal,
      isPublishing,
      runPublishing,
      selectedIds,
      selectedOffPage,
      handleSetAdminChoice,
      isUpdatingChoice,
      bulkBusy,
      runTier,
    ],
  );

  // Derived selection helpers for the card grid.
  const selectedSet = selectedKeys;
  const allOnPageSelected =
    initialData.length > 0 && initialData.every((p) => selectedSet.has(p._id));
  const someOnPageSelected = initialData.some((p) => selectedSet.has(p._id));
  const totalMatching = pagination?.total || 0;

  return (
    <>
      <div className='flex gap-10 items-center mb-4'>
        <h1 className='text-xl font-bold'>
          Total {pagination?.total || 0} Products
        </h1>
        <Link href='/admin/add-products' prefetch={false}>
          <Button
            className='bg-foreground text-background'
            endContent={<PlusIcon />}
            size='sm'
          >
            Add New
          </Button>
        </Link>
      </div>

      {/* Filters + bulk-action bar */}
      {topContent}

      {/* Select-all / clear row */}
      {initialData.length > 0 && (
        <div className='mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm'>
          <Checkbox
            size='sm'
            isSelected={allOnPageSelected}
            isIndeterminate={someOnPageSelected && !allOnPageSelected}
            onValueChange={(checked) =>
              checked ? selectAllOnPage() : deselectPage()
            }
          >
            Select all on this page
          </Checkbox>
          {totalMatching > initialData.length && (
            <button
              type='button'
              onClick={selectAllMatching}
              disabled={!!selectAllProgress}
              className='font-medium text-gray-900 underline underline-offset-2 hover:text-black disabled:cursor-wait disabled:text-gray-400'
              title='Selects every design matching the current search and filters, on every page'
            >
              {selectAllProgress
                ? `Selecting… ${selectAllProgress.done}/${selectAllProgress.pages}`
                : `Select all ${totalMatching.toLocaleString()} matching`}
            </button>
          )}
          {selectedIds.length > 0 && (
            <button
              type='button'
              onClick={clearSelection}
              className='font-medium text-red-500 hover:text-red-700'
            >
              Clear selection ({selectedIds.length.toLocaleString()})
            </button>
          )}
          <span className='text-xs text-gray-400'>
            Tip: Shift+click a checkbox to select a range
          </span>
          <label className='ml-auto flex items-center gap-2 text-xs text-gray-600'>
            Per page
            <select
              value={pagination?.limit || PER_PAGE_OPTIONS[0]}
              onChange={onPerPageChange}
              className='rounded-md border border-gray-300 bg-white px-2 py-1 text-sm'
            >
              {PER_PAGE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Product cards */}
      {initialData.length === 0 ? (
        <div className='py-16 text-center text-gray-400'>No products found</div>
      ) : (
        <div
          className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 transition-opacity duration-150 ${
            isPending ? 'opacity-50' : ''
          }`}
          aria-busy={isPending}
        >
          {initialData.map((product) =>
            renderProductCard(product, selectedSet.has(product._id)),
          )}
        </div>
      )}

      {/* Pagination */}
      {pagination?.totalPages > 1 && (
        <div className='mt-8 flex justify-center'>
          <Pagination
            isCompact
            showControls
            showShadow
            color='primary'
            page={pagination?.page || 1}
            total={pagination.totalPages}
            onChange={onPageChange}
          />
        </div>
      )}

      <Modal
        isOpen={isBundleModalOpen}
        onClose={handleCloseBundleModal}
        size='3xl'
        backdrop='blur'
        scrollBehavior='outside'
      >
        <ModalContent>
          <ModalHeader>Create Bundle Design</ModalHeader>
          <ModalBody className='gap-4'>
            <Input
              label='Bundle Name'
              value={bundleName}
              onValueChange={(v) => {
                setBundleName(v);
                setBundleSlug(slugify(v, { lower: true, strict: true }));
              }}
              isRequired
              variant='bordered'
            />
            <Input
              label='Bundle Slug'
              value={bundleSlug}
              onValueChange={setBundleSlug}
              isRequired
              variant='bordered'
            />
            <div className='flex flex-col gap-1'>
              <label className='text-sm font-medium text-gray-700'>
                Description
              </label>
              <div data-color-mode='light'>
                <MDEditor
                  value={bundleDescription}
                  onChange={(val) => setBundleDescription(val || '')}
                  height={220}
                  preview='edit'
                />
              </div>
            </div>
            <Input
              label='Meta Title'
              value={bundleMetaTitle}
              onValueChange={setBundleMetaTitle}
              variant='bordered'
            />
            <Textarea
              label='Meta Description'
              value={bundleMetaDescription}
              onValueChange={setBundleMetaDescription}
              variant='bordered'
              minRows={3}
            />
            <div className='flex flex-col gap-2'>
              <label className='text-sm font-medium'>
                Bundle Image <span className='text-red-500'>*</span>
              </label>
              <input
                type='file'
                accept='image/*'
                onChange={handleBundleImageChange}
                className='block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100'
              />
              {bundleImagePreview && (
                <img
                  src={bundleImagePreview}
                  className='w-32 h-32 object-cover rounded-lg border-2'
                  alt='preview'
                />
              )}
            </div>
          </ModalBody>
          <ModalFooter>
            <Button
              color='danger'
              variant='light'
              onPress={handleCloseBundleModal}
            >
              Cancel
            </Button>
            <Button
              color='primary'
              isLoading={isCreatingBundle}
              onPress={handleSubmitBundle}
            >
              Create Bundle
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Bulk move to another category */}
      <Modal isOpen={isMoveOpen} onClose={closeMove} size='md'>
        <ModalContent>
          <ModalHeader>
            Move {selectedIds.length.toLocaleString()} design
            {selectedIds.length === 1 ? '' : 's'}
          </ModalHeader>
          <ModalBody className='gap-3'>
            <Select
              instanceId='move-category'
              placeholder='New category'
              options={categoryOptions}
              value={moveCategory}
              onChange={(o) => {
                setMoveCategory(o);
                setMoveSubCategory(null);
              }}
              styles={customSelectStyles}
            />
            <Select
              instanceId='move-sub-category'
              placeholder='Sub-category (optional)'
              isClearable
              isDisabled={!moveCategory || moveSubOptions.length === 0}
              options={moveSubOptions}
              value={moveSubCategory}
              onChange={setMoveSubCategory}
              styles={customSelectStyles}
            />
            <p className='text-xs text-gray-500'>
              Without a sub-category, the designs&apos; old sub-category is
              cleared (it belongs to the old category).
            </p>
          </ModalBody>
          <ModalFooter>
            <Button variant='light' onPress={closeMove}>
              Cancel
            </Button>
            <Button
              className='bg-gray-900 text-white'
              isLoading={!!bulkBusy}
              isDisabled={!moveCategory}
              onPress={submitMove}
            >
              Move
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete (one design or the selection) — typed confirmation */}
      <Modal isOpen={!!deleteTarget} onClose={closeDelete} size='md'>
        <ModalContent>
          <ModalHeader className='text-danger'>
            Delete {(deleteTarget?.length || 0).toLocaleString()} design
            {deleteTarget?.length === 1 ? '' : 's'} for good?
          </ModalHeader>
          <ModalBody className='gap-3'>
            <p className='text-sm text-gray-700'>
              This removes the design{deleteTarget?.length === 1 ? '' : 's'},
              {' '}their files, images, reviews and favourites, and takes them
              out of any bundle. It cannot be undone. To only hide a design,
              set it Inactive instead.
            </p>
            <Input
              label='Type DELETE to confirm'
              value={deleteConfirmText}
              onValueChange={setDeleteConfirmText}
              variant='bordered'
              autoFocus
            />
          </ModalBody>
          <ModalFooter>
            <Button variant='light' onPress={closeDelete}>
              Cancel
            </Button>
            <Button
              color='danger'
              isLoading={!!bulkBusy}
              isDisabled={deleteConfirmText !== 'DELETE'}
              onPress={submitDelete}
            >
              Delete
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Single-product pin. Mounted only while a product is chosen so the
          draft/boards queries don't fire on every page load. */}
      {pinProductId && (
        <PinToPinterestModal
          isOpen={!!pinProductId}
          onClose={() => setPinProductId(null)}
          productId={pinProductId}
        />
      )}

      {scheduleIds && (
        <PublishScheduleModal
          isOpen={!!scheduleIds}
          productIds={scheduleIds}
          onClose={(saved) => {
            setScheduleIds(null);
            if (saved)
              startTransition(() => {
                setSelectedKeys(new Set([]));
                router.refresh();
              });
          }}
        />
      )}

      {isBulkPinOpen && (
        <BulkPinToPinterestModal
          isOpen={isBulkPinOpen}
          onClose={(queued) => {
            setIsBulkPinOpen(false);
            if (queued) setSelectedKeys(new Set([]));
          }}
          productIds={selectedIds}
        />
      )}
    </>
  );
}
