import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Lock, ShieldAlert, X } from "lucide-react";
import { api } from "./api";
import {
  clearLocalSync,
  loadLocalSync,
  mergeById,
  mergePrependById,
  mergeTrends,
  saveLocalSync,
} from "./localSync";
import AdminConsoleModal from "./components/AdminConsoleModal";
import AdminDashboard from "./components/AdminDashboard";
import AdminDataManager from "./components/AdminDataManager";
import AIPrediction from "./components/AIPrediction";
import AnalyticsImpact from "./components/AnalyticsImpact";
import AuthModal from "./components/AuthModal";
import InventoryManager from "./components/InventoryManager";
import KitchenDashboard from "./components/KitchenDashboard";
import LandingPage from "./components/LandingPage";
import { AdminMobileBottomNav } from "./components/MobileBottomNav";
import NGOMatching from "./components/NGOMatching";
import OperationsAdvisorPanel from "./components/OperationsAdvisorPanel";
import SavedReportsModal from "./components/SavedReportsModal";
import ScenarioWalkthrough from "./components/ScenarioWalkthrough";
import Sidebar from "./components/Sidebar";
import SurplusVerification from "./components/SurplusVerification";
import TopAuthBar from "./components/TopAuthBar";
import UserPortal from "./components/UserPortal";

function readRouteFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const v = params.get("view");
  const t = params.get("tab") || "dashboard";
  if (v === "admin" || v === "user") {
    return { view: v, tab: t };
  }
  return { view: "landing", tab: "dashboard" };
}

export default function App() {
  const initialRoute = readRouteFromUrl();
  const [viewMode, setViewMode] = useState(initialRoute.view); // "landing" | "admin" | "user"
  const [role, setRole] = useState(initialRoute.view === "user" ? "user" : "admin");
  const [activeTab, setActiveTab] = useState(initialRoute.tab);

  const [session, setSession] = useState(null);
  const [savedReports, setSavedReports] = useState([]);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("food_bachao_theme") || "light";
    } catch {
      return "light";
    }
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState("user");
  const [adminConsoleOpen, setAdminConsoleOpen] = useState(false);
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [adminAdvisorOpen, setAdminAdvisorOpen] = useState(false);

  const [dashboard, setDashboard] = useState(null);
  const [institutions, setInstitutions] = useState([]);
  const [ngos, setNGOs] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [productionLogs, setProductionLogs] = useState([]);
  const [predictionData, setPredictionData] = useState(null);
  const [surplusBatches, setSurplusBatches] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  const [scenarioOpen, setScenarioOpen] = useState(false);
  const [scenarioStep, setScenarioStep] = useState(0);
  const [scenarioBatchId, setScenarioBatchId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const localSyncRef = useRef(loadLocalSync());

  const mutateLocalSync = (fn) => {
    const next = { ...localSyncRef.current };
    fn(next);
    localSyncRef.current = next;
    saveLocalSync(next);
  };

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem("food_bachao_theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const refreshAll = useCallback(async () => {
    try {
      const [sess, reps, dash, insts, ngoList, inv, prod, preds, surp, anal] =
        await Promise.all([
          api.getSession(),
          api.getReports(),
          api.getDashboard(),
          api.getInstitutions(),
          api.getNGOs(),
          api.getInventory(),
          api.getProduction(),
          api.getPredictions(),
          api.getSurplus(),
          api.getAnalytics(),
        ]);
      setSession(sess);
      const isPostgres = sess?.database?.engine === "postgres";
      if (isPostgres) {
        localSyncRef.current = clearLocalSync();
        setSavedReports(reps);
        setDashboard(dash);
        setInstitutions(insts);
        setNGOs(ngoList);
        setInventory(inv);
        setProductionLogs(prod);
        setPredictionData(preds);
        setSurplusBatches(surp);
        setAnalytics(anal);
      } else {
        const sync = localSyncRef.current;
        const mergedInsts = mergeById(insts, sync.addedInstitutions, {}, sync.deletedInstitutionIds);
        const mergedNgos = mergeById(ngoList, sync.addedNGOs, {}, sync.deletedNGOIds);
        const mergedInv = mergePrependById(inv, sync.addedInventory, sync.inventoryUpdates);
        const mergedProd = mergePrependById(prod, sync.addedProduction);
        const mergedSurp = mergePrependById(surp, sync.addedSurplus, sync.surplusOverrides);
        const mergedReports = mergePrependById(reps, sync.addedReports, {}, sync.deletedReportIds);
        const mergedTrends = mergeTrends(dash?.trends, sync.trendOverrides);
        const mergedPredHistory = mergePrependById(preds?.history, sync.addedPredictions);

        setSavedReports(mergedReports);
        setInstitutions(mergedInsts);
        setNGOs(mergedNgos);
        setInventory(mergedInv);
        setProductionLogs(mergedProd);
        setSurplusBatches(mergedSurp);
        setPredictionData(
          preds ? { ...preds, history: mergedPredHistory } : preds
        );
        setDashboard(
          dash
            ? {
                ...dash,
                trends: mergedTrends,
                prediction_history: mergedPredHistory,
                kpis: {
                  ...dash.kpis,
                  active_kitchens: mergedInsts.length,
                  active_ngos: mergedNgos.filter((n) => n.verified).length,
                },
              }
            : dash
        );
        setAnalytics(
          anal
            ? {
                ...anal,
                trends: mergedTrends,
              }
            : anal
        );
      }
    } catch (err) {
      console.error("Failed to fetch ecosystem state:", err);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const onPopState = () => {
      const next = readRouteFromUrl();
      setViewMode(next.view);
      setActiveTab(next.tab);
      setRole(next.view === "user" ? "user" : "admin");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateTo = useCallback((nextView, nextTab = "dashboard", replace = false) => {
    setViewMode(nextView);
    if (nextTab) setActiveTab(nextTab);
    setRole(nextView === "user" ? "user" : "admin");
    const targetUrl =
      nextView === "landing"
        ? "/"
        : nextView === "user"
        ? "/?view=user"
        : `/?view=admin&tab=${encodeURIComponent(nextTab || "dashboard")}`;
    if (replace) {
      window.history.replaceState({ view: nextView, tab: nextTab }, "", targetUrl);
    } else {
      window.history.pushState({ view: nextView, tab: nextTab }, "", targetUrl);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleSelectAdminTab = useCallback(
    (nextTab) => {
      navigateTo("admin", nextTab);
    },
    [navigateTo]
  );

  const openSignIn = () => {
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = async (newSess) => {
    setSession(newSess);
    await refreshAll();
    if (newSess?.user?.role === "admin") {
      navigateTo("admin", "dashboard");
      notify(`Signed in as Admin (${newSess.user.name})`);
    } else if (newSess?.user) {
      navigateTo("user");
      notify(`Signed in as User (${newSess.user.name})`);
    }
  };

  const handleGoogleCredential = async (credential, persona) => {
    const sess = await api.googleLogin({ credential, persona });
    await handleAuthSuccess(sess);
  };

  const handleLogout = async () => {
    const sess = await api.logout();
    setSession(sess);
    setAdminConsoleOpen(false);
    navigateTo("landing");
    notify("Signed out");
  };

  const handleLaunch = (targetUi, targetTab, openScenario = false) => {
    const isAdminUser = session?.user?.role === "admin";
    if (targetUi === "admin" && !isAdminUser) {
      openSignIn("admin");
      notify("Admin sign-in required to access the Admin Governance UI");
      return;
    }
    if (targetUi === "user") {
      navigateTo("user");
    } else {
      navigateTo("admin", targetTab || "dashboard");
      if (openScenario) {
        setScenarioOpen(true);
        setScenarioStep(0);
      }
    }
  };

  const withAuthErrorHandling = async (fn) => {
    try {
      return await fn();
    } catch (err) {
      notify(err.message);
      if (err.message.toLowerCase().includes("sign in")) {
        openSignIn("user");
      }
      throw err;
    }
  };

  const handleCreateProduction = (payload) =>
    withAuthErrorHandling(async () => {
      const res = await api.createProduction(payload);
      if (session?.database?.engine !== "postgres") {
        mutateLocalSync((s) => {
          if (res?.production) s.addedProduction = [res.production, ...s.addedProduction];
          if (res?.surplus_batch) s.addedSurplus = [res.surplus_batch, ...s.addedSurplus];
        });
      }
      await refreshAll();
      notify(`Production batch logged (${res.production_id})`);
      return res;
    });

  const handleRunPredict = (payload) =>
    withAuthErrorHandling(async () => {
      const res = await api.predictDemand(payload);
      if (session?.database?.engine !== "postgres" && res?.prediction_id) {
        mutateLocalSync((s) => {
          s.addedPredictions = [
            {
              id: res.prediction_id,
              institution_id: payload.institution_id,
              target_date: new Date().toISOString().slice(0, 10),
              meal_slot: payload.meal_slot,
              expected_attendance: payload.expected_attendance,
              predicted_meals: res.predicted_meals,
              suggested_prep_meals: res.suggested_prep_meals,
              actual_meals: null,
              predicted_kg: res.predicted_kg,
              actual_kg: null,
              accuracy_pct: 95.0,
            },
            ...s.addedPredictions,
          ];
        });
      }
      await refreshAll();
      notify(`AI Forecast: ${res.predicted_meals} meals (${res.waste_avoided_kg} kg saved)`);
      return res;
    });

  const handleVerifySurplus = (id, payload) =>
    withAuthErrorHandling(async () => {
      const updated = await api.verifySurplus(id, payload);
      if (updated && updated.id) {
        if (session?.database?.engine !== "postgres") {
          mutateLocalSync((s) => {
            s.surplusOverrides = { ...s.surplusOverrides, [updated.id]: updated };
          });
        }
        setSurplusBatches((prev) => {
          const exists = prev.some((b) => b.id === updated.id);
          if (!exists) return [updated, ...prev];
          return prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b));
        });
      }
      await refreshAll();
      notify(`${id} updated: ${updated.safety_status}`);
      return updated;
    });

  const handleAssignNGO = (batchId, ngoId) =>
    withAuthErrorHandling(async () => {
      const ngo = ngos.find((n) => n.id === ngoId);
      await api.assignNGO(batchId, ngoId);
      const current = surplusBatches.find((b) => b.id === batchId);
      if (current) {
        const nextRow = {
          ...current,
          matched_ngo_id: ngoId,
          matched_ngo_name: ngo?.name || ngoId,
          redistribution_status: "Matched",
        };
        if (session?.database?.engine !== "postgres") {
          mutateLocalSync((s) => {
            s.surplusOverrides = { ...s.surplusOverrides, [batchId]: nextRow };
          });
        }
        setSurplusBatches((prev) => prev.map((b) => (b.id === batchId ? nextRow : b)));
      }
      await refreshAll();
      notify(`Matched ${batchId} & notified NGO partner`);
    });

  const handleUpdateStatus = (batchId, status) =>
    withAuthErrorHandling(async () => {
      await api.updateSurplusStatus(batchId, status);
      const current = surplusBatches.find((b) => b.id === batchId);
      if (current) {
        const nextRow =
          status === "Rejected"
            ? { ...current, matched_ngo_id: null, matched_ngo_name: null, redistribution_status: "Available" }
            : { ...current, redistribution_status: status };
        if (session?.database?.engine !== "postgres") {
          mutateLocalSync((s) => {
            s.surplusOverrides = { ...s.surplusOverrides, [batchId]: nextRow };
          });
        }
        setSurplusBatches((prev) => prev.map((b) => (b.id === batchId ? nextRow : b)));
      }
      await refreshAll();
      notify(`${batchId} status → ${status}`);
    });

  const handleUpdateStock = (id, delta) =>
    withAuthErrorHandling(async () => {
      const updated = await api.updateInventory(id, delta);
      if (session?.database?.engine !== "postgres" && updated?.id) {
        mutateLocalSync((s) => {
          s.inventoryUpdates = { ...s.inventoryUpdates, [updated.id]: updated };
        });
        setInventory((prev) => prev.map((it) => (it.id === updated.id ? { ...it, ...updated } : it)));
      }
      await refreshAll();
      notify("Inventory stock updated");
    });

  const handleAddStock = (payload) =>
    withAuthErrorHandling(async () => {
      const created = await api.addInventory(payload);
      if (session?.database?.engine !== "postgres" && created?.id) {
        mutateLocalSync((s) => {
          s.addedInventory = [created, ...s.addedInventory];
        });
        setInventory((prev) => [created, ...prev]);
      }
      await refreshAll();
      notify("New ingredient added to inventory");
    });

  const handleCreateInstitution = (payload) =>
    withAuthErrorHandling(async () => {
      const res = await api.createInstitution(payload);
      if (session?.database?.engine !== "postgres" && res?.id) {
        mutateLocalSync((s) => {
          s.addedInstitutions = [...s.addedInstitutions, res];
          s.deletedInstitutionIds = s.deletedInstitutionIds.filter((x) => x !== res.id);
        });
        setInstitutions((prev) => [...prev, res]);
      }
      await refreshAll();
      notify(`Institution added (${res.id})`);
      return res;
    });

  const handleDeleteInstitution = (id) =>
    withAuthErrorHandling(async () => {
      await api.deleteInstitution(id);
      if (session?.database?.engine !== "postgres") {
        mutateLocalSync((s) => {
          s.addedInstitutions = s.addedInstitutions.filter((x) => x.id !== id);
          if (!s.deletedInstitutionIds.includes(id)) {
            s.deletedInstitutionIds = [...s.deletedInstitutionIds, id];
          }
        });
        setInstitutions((prev) => prev.filter((x) => x.id !== id));
      }
      await refreshAll();
      notify(`Removed institution ${id}`);
    });

  const handleCreateNGO = (payload) =>
    withAuthErrorHandling(async () => {
      const res = await api.createNGO(payload);
      if (session?.database?.engine !== "postgres" && res?.id) {
        mutateLocalSync((s) => {
          s.addedNGOs = [...s.addedNGOs, res];
          s.deletedNGOIds = s.deletedNGOIds.filter((x) => x !== res.id);
        });
        setNGOs((prev) => [...prev, res]);
      }
      await refreshAll();
      notify(`Partner NGO registered (${res.id})`);
      return res;
    });

  const handleDeleteNGO = (id) =>
    withAuthErrorHandling(async () => {
      await api.deleteNGO(id);
      if (session?.database?.engine !== "postgres") {
        mutateLocalSync((s) => {
          s.addedNGOs = s.addedNGOs.filter((x) => x.id !== id);
          if (!s.deletedNGOIds.includes(id)) {
            s.deletedNGOIds = [...s.deletedNGOIds, id];
          }
        });
        setNGOs((prev) => prev.filter((x) => x.id !== id));
      }
      await refreshAll();
      notify(`Removed partner NGO ${id}`);
    });

  const handleUpsertTrend = (payload) =>
    withAuthErrorHandling(async () => {
      await api.upsertTrend(payload);
      if (session?.database?.engine !== "postgres") {
        mutateLocalSync((s) => {
          s.trendOverrides = { ...s.trendOverrides, [payload.date.trim()]: { ...payload, date: payload.date.trim() } };
        });
      }
      await refreshAll();
      notify(`Updated daily trend (${payload.date})`);
    });

  const handleSaveSnapshot = () =>
    withAuthErrorHandling(async () => {
      if (!dashboard?.kpis) return;
      const rep = await api.saveReport({
        title: `Food Bachao Impact Snapshot (${new Date().toLocaleTimeString()})`,
        summary: dashboard.kpis,
      });
      if (session?.database?.engine !== "postgres" && rep?.id) {
        mutateLocalSync((s) => {
          s.addedReports = [rep, ...s.addedReports];
        });
      }
      await refreshAll();
      notify(`Saved snapshot ${rep.id}`);
    });

  const handleDeleteReport = async (id) => {
    await api.deleteReport(id);
    if (session?.database?.engine !== "postgres") {
      mutateLocalSync((s) => {
        s.addedReports = s.addedReports.filter((x) => x.id !== id);
        if (!s.deletedReportIds.includes(id)) {
          s.deletedReportIds = [...s.deletedReportIds, id];
        }
      });
    }
    await refreshAll();
    notify(`Deleted snapshot ${id}`);
  };

  const handleResetDemo = async () => {
    await api.resetDemo();
    localSyncRef.current = clearLocalSync();
    setScenarioBatchId(null);
    setScenarioStep(0);
    await refreshAll();
    notify("Demo database reset to clean initial state");
  };

  const handleRunAutoStep = async (stepNum) => {
    setBusy(true);
    try {
      if (stepNum === 1 || stepNum === 2) {
        setActiveTab("predict");
        const pred = await handleRunPredict({
          institution_id: "TMSL-CANTEEN",
          day_of_week: "Monday",
          meal_slot: "Lunch",
          expected_attendance: 520,
          special_event: false,
          weather_rain: false,
          prev_consumption_ratio: 0.94,
        });
        notify(`Step ${stepNum}: AI predicted ${pred.predicted_meals} meals (${pred.waste_avoided_kg} kg avoided)`);
        setScenarioStep(stepNum === 1 ? 1 : 2);
      } else if (stepNum === 3 || stepNum === 4) {
        setActiveTab(stepNum === 3 ? "kitchen" : "surplus");
        let targetId = scenarioBatchId;
        if (!targetId) {
          const prod = await handleCreateProduction({
            institution_id: "TMSL-CANTEEN",
            food_item: "Demo Batch: Steamed Rice, Dal & Paneer Curry",
            meal_slot: "Lunch",
            food_type: "Cooked Meals",
            prepared_kg: 210,
            expected_meals: 500,
            meals_served: 455,
            consumed_kg: 192,
            holding_temp_c: 65.0,
          });
          targetId = prod.surplus_batch_id;
          setScenarioBatchId(targetId);
        }
        notify(`Step ${stepNum}: Surplus batch ${targetId} detected & queued for FSSAI verification`);
        setScenarioStep(stepNum === 3 ? 3 : 4);
      } else if (stepNum === 5) {
        setActiveTab("surplus");
        const target =
          scenarioBatchId ||
          surplusBatches.find((b) => b.safety_status === "Pending Verification")?.id;
        if (target) {
          setScenarioBatchId(target);
          await handleVerifySurplus(target, {
            temp_ok: true,
            time_ok: true,
            sensory_ok: true,
            packaging_ok: true,
            holding_temp_c: 64.5,
            verifier_name: "A. Verma (FSSAI Lead · Demo)",
            decision: "approve",
            notes: "Verified safe in live interactive demo",
          });
        }
        setScenarioStep(5);
      } else if (stepNum === 6) {
        setActiveTab("ngos");
        const target =
          scenarioBatchId ||
          surplusBatches.find((b) => b.redistribution_status === "Available")?.id;
        if (target) {
          setScenarioBatchId(target);
          const matches = await api.getSurplusMatches(target);
          if (matches.length > 0) {
            await handleAssignNGO(target, matches[0].ngo_id);
          }
        }
        setScenarioStep(6);
      } else if (stepNum === 7) {
        setActiveTab("ngos");
        const target =
          scenarioBatchId ||
          surplusBatches.find((b) =>
            ["Matched", "Accepted", "Pickup Assigned", "Collected"].includes(
              b.redistribution_status
            )
          )?.id;
        if (target) {
          await handleUpdateStatus(target, "Delivered");
        }
        setScenarioStep(7);
      } else if (stepNum === 8) {
        setActiveTab("dashboard");
        await refreshAll();
        notify("Step 8: Impact KPIs & Beneficiaries updated live!");
      }
    } finally {
      setBusy(false);
    }
  };

  const counts = {
    inventoryAlert: inventory.filter((i) => i.status !== "Healthy").length,
    pendingVerify: surplusBatches.filter((b) => b.safety_status === "Pending Verification")
      .length,
    activeDonations: surplusBatches.filter((b) =>
      ["Available", "Matched", "Accepted", "Pickup Assigned", "Collected"].includes(
        b.redistribution_status
      )
    ).length,
  };

  const sharedModals = (
    <>
      <AuthModal
        open={authModalOpen}
        session={session}
        onClose={() => setAuthModalOpen(false)}
        onGoogleCredential={handleGoogleCredential}
      />
      <AdminConsoleModal
        open={adminConsoleOpen && session?.user?.role === "admin"}
        onClose={() => setAdminConsoleOpen(false)}
        onSaved={(newSess) => {
          setSession(newSess);
          refreshAll();
        }}
      />
      <SavedReportsModal
        open={savedModalOpen}
        reports={savedReports}
        onClose={() => setSavedModalOpen(false)}
        onDelete={handleDeleteReport}
      />
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-500/30 bg-forest-950 px-4 py-3 text-xs font-semibold text-emerald-200 shadow-xl">
          {toast}
        </div>
      )}
    </>
  );

  if (viewMode === "landing") {
    return (
      <>
        <LandingPage
          onLaunchPlatform={handleLaunch}
          liveKpis={dashboard?.kpis}
          session={session}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
          savedCount={savedReports.length}
          onOpenSaved={() => setSavedModalOpen(true)}
          onOpenSignIn={openSignIn}
          onOpenAdminConsole={() => setAdminConsoleOpen(true)}
          onLogout={handleLogout}
        />
        {sharedModals}
      </>
    );
  }

  // Distinct Streamlined UI for Users (Kitchen Staff & NGO Partners)
  if (viewMode === "user") {
    return (
      <div className="min-h-screen bg-[#f6faf7] dark:bg-slate-950">
        <TopAuthBar
          session={session}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
          savedCount={savedReports.length}
          onOpenSaved={() => setSavedModalOpen(true)}
          onOpenSignIn={openSignIn}
          onOpenAdminConsole={() => setAdminConsoleOpen(true)}
          onLogout={handleLogout}
          onGoHome={() => navigateTo("landing")}
          uiLabel="User Portal UI"
          canGoHome={true}
        />
        <UserPortal
          session={session}
          dashboard={dashboard}
          institutions={institutions}
          ngos={ngos}
          inventory={inventory}
          productionLogs={productionLogs}
          predictionData={predictionData}
          surplusBatches={surplusBatches}
          onCreateProduction={handleCreateProduction}
          onRunPredict={handleRunPredict}
          onVerifySurplus={handleVerifySurplus}
          onFetchMatches={(id) => api.getSurplusMatches(id)}
          onAssignNGO={handleAssignNGO}
          onUpdateStatus={handleUpdateStatus}
          onUpdateStock={handleUpdateStock}
          onAddStock={handleAddStock}
          onSaveSnapshot={handleSaveSnapshot}
          onAskAdvisor={(q, provider, model) => api.askAdvisor(q, provider, model)}
        />
        {sharedModals}
      </div>
    );
  }

  // Strict guard: only authenticated Admins may view or interact with the Admin UI
  if (viewMode === "admin" && session === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6faf7] dark:bg-slate-950">
        <div className="card-surface p-6 text-center text-sm font-medium text-slate-600 dark:text-slate-300">
          Verifying administrator access...
        </div>
        {sharedModals}
      </div>
    );
  }

  if (viewMode === "admin" && session?.user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#f6faf7] dark:bg-slate-950">
        <TopAuthBar
          session={session}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
          savedCount={savedReports.length}
          onOpenSaved={() => setSavedModalOpen(true)}
          onOpenSignIn={openSignIn}
          onOpenAdminConsole={() => {}}
          onLogout={handleLogout}
          onGoHome={() => navigateTo("landing")}
          uiLabel="Restricted"
          canGoHome={true}
        />
        <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 shadow-sm dark:bg-indigo-950 dark:text-indigo-300">
            <Lock className="h-8 w-8" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-forest-950 dark:text-white">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            The Admin Governance UI, database controls, API key vault, and audit logs are
            restricted strictly to authorized administrators.
          </p>
          {session?.user && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Signed in as <strong>{session.user.name}</strong> ({session.user.role}).
                Please sign in with an Admin account.
              </span>
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={openSignIn}
              className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-forest-800"
            >
              <Lock className="h-4 w-4 text-emerald-300" />
              Sign In with Google
            </button>
            <button
              onClick={() => navigateTo("user")}
              className="rounded-xl border border-emerald-900/20 bg-white px-4 py-2.5 text-sm font-semibold text-forest-950 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              Open User Portal UI
            </button>
          </div>
        </div>
        {sharedModals}
      </div>
    );
  }

  // Distinct Executive Governance UI for Admins
  return (
    <div className="min-h-screen bg-[#f6faf7] dark:bg-slate-950">
      <TopAuthBar
        session={session}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
        savedCount={savedReports.length}
        onOpenSaved={() => setSavedModalOpen(true)}
        onOpenSignIn={openSignIn}
        onOpenAdminConsole={() => setAdminConsoleOpen(true)}
        onLogout={handleLogout}
        onGoHome={() => navigateTo("landing")}
        uiLabel="Admin Governance UI"
        canGoHome={true}
      />
      <div className="lg:flex">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={handleSelectAdminTab}
          role={role}
          setRole={setRole}
          onGoHome={() => navigateTo("landing")}
          onOpenScenario={() => setScenarioOpen(true)}
          onResetDemo={handleResetDemo}
          counts={counts}
        />

        <main className="min-w-0 max-w-full flex-1 p-3 pb-24 sm:p-6 lg:p-8 lg:pb-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2.5 text-[11px] text-indigo-950 sm:px-4 sm:text-xs">
            <span>
              <strong>Admin Governance View:</strong> Full oversight across all 4
              institutions, ML metrics, NGO audit trail, and system policies.
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAdminAdvisorOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-1 font-semibold text-forest-900 hover:bg-emerald-100"
              >
                <Bot className="h-3.5 w-3.5 text-emerald-700" />
                {adminAdvisorOpen ? "Close AI Advisor" : "AI Advisor (19 Models)"}
              </button>
              <button
                onClick={handleSaveSnapshot}
                className="rounded-lg border border-indigo-300 bg-white px-3 py-1 font-semibold text-indigo-900 hover:bg-indigo-100"
              >
                Save Snapshot
              </button>
              {session?.user?.role === "admin" ? (
                <button
                  onClick={() => setAdminConsoleOpen(true)}
                  className="rounded-lg bg-indigo-600 px-3 py-1 font-semibold text-white hover:bg-indigo-700"
                >
                  Open Admin Console
                </button>
              ) : (
                <button
                  onClick={openSignIn}
                  className="rounded-lg bg-indigo-600 px-3 py-1 font-semibold text-white hover:bg-indigo-700"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          </div>

          <ScenarioWalkthrough
            open={scenarioOpen}
            onClose={() => setScenarioOpen(false)}
            currentStep={scenarioStep}
            setCurrentStep={setScenarioStep}
            onNavigate={(r, t) => {
              setRole(r);
              setActiveTab(t);
            }}
            onRunAutoStep={handleRunAutoStep}
            busy={busy}
          />

          {activeTab === "dashboard" && (
            <AdminDashboard data={dashboard} onNavigate={handleSelectAdminTab} />
          )}
          {activeTab === "kitchen" && (
            <KitchenDashboard
              institutions={institutions}
              productionLogs={productionLogs}
              onCreateProduction={handleCreateProduction}
              onNavigate={handleSelectAdminTab}
            />
          )}
          {activeTab === "inventory" && (
            <InventoryManager
              inventory={inventory}
              institutions={institutions}
              onUpdateStock={handleUpdateStock}
              onAddItem={handleAddStock}
            />
          )}
          {activeTab === "predict" && (
            <AIPrediction
              institutions={institutions}
              predictionData={predictionData}
              onRunPredict={handleRunPredict}
            />
          )}
          {activeTab === "surplus" && (
            <SurplusVerification
              session={session}
              surplusBatches={surplusBatches}
              onVerifySurplus={handleVerifySurplus}
              onNavigate={handleSelectAdminTab}
            />
          )}
          {activeTab === "ngos" && (
            <NGOMatching
              role={role}
              institutions={institutions}
              ngos={ngos}
              surplusBatches={surplusBatches}
              onFetchMatches={(id) => api.getSurplusMatches(id)}
              onAssignNGO={handleAssignNGO}
              onUpdateStatus={handleUpdateStatus}
            />
          )}
          {activeTab === "database" && (
            <AdminDataManager
              session={session}
              institutions={institutions}
              ngos={ngos}
              onCreateInstitution={handleCreateInstitution}
              onDeleteInstitution={handleDeleteInstitution}
              onCreateNGO={handleCreateNGO}
              onDeleteNGO={handleDeleteNGO}
              onUpsertTrend={handleUpsertTrend}
              onOpenSignIn={openSignIn}
            />
          )}
          {activeTab === "analytics" && <AnalyticsImpact analytics={analytics} />}
        </main>
      </div>

      {/* Admin Mobile Bottom Navigation */}
      <AdminMobileBottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          handleSelectAdminTab(tab);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenAdvisor={() => setAdminAdvisorOpen((v) => !v)}
        onOpenScenario={() => setScenarioOpen(true)}
        onResetDemo={handleResetDemo}
        counts={counts}
      />

      {/* Admin Floating / Toggleable AI Advisor Drawer */}
      {adminAdvisorOpen && (
        <div className="fixed inset-x-3 bottom-20 z-40 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[360px]">
          <div className="relative">
            <button
              onClick={() => setAdminAdvisorOpen(false)}
              title="Close AI Advisor"
              className="absolute right-2 top-2 z-10 rounded-lg bg-white/10 p-1 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
            <OperationsAdvisorPanel
              session={session}
              heightClass="h-[68vh] max-h-[520px] sm:h-[520px]"
              onAskAdvisor={(q, provider, model) => api.askAdvisor(q, provider, model)}
            />
          </div>
        </div>
      )}
      {sharedModals}
    </div>
  );
}
