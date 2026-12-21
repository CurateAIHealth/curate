"use client"
import SessionExpiredPopup from "@/Components/LoginSesion/page";
import PermissionDeniedPopup from "@/Components/Permission/page";
import { TAB_ACCESS_CONTROL } from "@/Lib/Content";
import { Update_Main_Filter_Status, UpdateUserType } from "@/Redux/action";
import {
  User,
  IndianRupee,
  ReceiptIndianRupee,
  HandCoins,
  Building2,
  WalletCards,
  BadgeCheck,
  CircleX,
  CheckCircle2,
  ChartColumn,
  RotateCcw,
  FilePenLine,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

export default function AccountingSub(){
      const stats=useSelector((state:any)=>state.DashBoardCount)
        const [showPermissionPopup, setShowPermissionPopup] = useState(false);
          const [LoginEmailPop,setLoginEmailPop]=useState(false)
          const [isNavigating, setIsNavigating] = useState(false);
          const authenticatedUser = useSelector((state: any) => state.authenticatedUser);
 const [loadingMessage, setLoadingMessage] = useState<any>("");

  const loggedInEmail = useSelector((state: any) => state.LoggedInEmail)
        const router = useRouter()
        const dispatch=useDispatch()
      const tabs = useMemo(
  () => [
    {
      name: "Timesheet",
      count: stats.timesheetcount,
      icon: User,
      bg: "bg-green-500",
    },
        {
      name: "RevenueAnalytics",
      count: 0, 
      icon: ChartColumn,
      bg: "bg-violet-500",
    },
  
    {
      name: "HCA Payment",
      count: stats.HCAPaymentCount || 0,
      icon: HandCoins,
      bg: "bg-blue-500",
    },
    {
      name: "Client Payment",
      count: stats.ClientPaymentCount || 0,
      icon: Building2,
      bg: "bg-cyan-500",
    },
    {
      name: "Staff Payment",
      count: stats.StaffPaymentCount || 0,
      icon: WalletCards,
      bg: "bg-purple-500",
    },
    // {
    //   name: "Payable",
    //   count: stats.PaymentCompleteAccountingCount || 0,
    //   icon: BadgeCheck,
    //   bg: "bg-emerald-500",
    // },
    // {
    //   name: "Reject",
    //   count: stats.RejectListCount || 0,
    //   icon: CircleX,
    //   bg: "bg-red-500",
    // },
    // {
    //   name: "Paid",
    //   count: stats.SuccessfulPaymentsCount || 0,
    //   icon: CheckCircle2,
    //   bg: "bg-teal-500",
    // },
    {
      name: "Invoices",
      count: stats.invoiceCount,
      icon: ReceiptIndianRupee,
      bg: "bg-lime-500",
    },
    {
      name: "ModifyInvoice",
      count: 0,
      icon: FilePenLine,
      bg: "bg-amber-500",
    },
    {
      name: "Pending refunds",
      count: stats.PendingRefundsCount || 0,
      icon: RotateCcw,
      bg: "bg-orange-500",
    },
    {
      name: "RefundAccount",
      count: stats.PendingProceedRefundCount || 0,
      icon: IndianRupee,
      bg: "bg-rose-500",
    },
  ],
  [stats]
);

const handleLogout = () => {
  
  router.push("/DashBoard")
                      dispatch(Update_Main_Filter_Status(""));
    dispatch(UpdateUserType(""));
   
}

const normalizeTab = (value: string) => {
  const normalized = value.toLowerCase().replace(/[^a-z0-9]/g, "");

  const aliases: Record<string, string> = {
    staffattendece: "staffattendance",
    staffmanagement: "staffmanagement",
  };

  return aliases[normalized] || normalized;
};

const canAccessTab = useCallback(
  (tab: string, email: string | null) => {
    if (!authenticatedUser) return false;

    // Staff permissions
    if (authenticatedUser.accountType === "staff") {
      const allowedTabs = [
        ...(authenticatedUser.accessTabs?.general ?? []),
        ...(authenticatedUser.accessTabs?.accounting ?? []),
      ];

      return allowedTabs.some(
        (allowed: string) =>
          normalizeTab(allowed) === normalizeTab(tab)
      );
    }

    // Existing Registration permissions
    if (!email) return false;

    if (TAB_ACCESS_CONTROL.ALL?.includes(email)) return true;

    return TAB_ACCESS_CONTROL[tab]?.includes(email) ?? false;
  },
  [authenticatedUser]
);

   
const navigationLock = useRef(false);

const routeMap: Record<string, () => void> = {
 
  Timesheet: () => {
    dispatch(Update_Main_Filter_Status("Timesheet"));
    dispatch(UpdateUserType("patient"));
    setIsNavigating(false);
    router.replace("/AdminPage");
  },
  
  RevenueAnalytics: () => router.replace("/RevenueAnalytics"),
  "HCA Payment": () => router.replace("/HCAAccounts"),
  "Client Payment": () => router.replace("/ClientPayment"),
  "Staff Payment": () => router.replace("/StaffPayment"),
  Invoices: () => router.replace("/Invoices"),
  ModifyInvoice: () => router.replace("/ModifyInvoice"),
  "Pending refunds": () => router.replace("/PendingRefunds"),
  RefundAccount: () => router.replace("/PendingProceedRefund")
};

const Switching = (tab: string) => {
  if (!loggedInEmail) {
    setLoginEmailPop(true);
    return;
  }

  if (!canAccessTab(tab, loggedInEmail)) {
    setShowPermissionPopup(true);
    return;
  }
setIsNavigating(true);

    setLoadingMessage(`Preparing ${tab} page...`);
  routeMap[tab]?.();
};
      
    return(
        <div>
 <div className="relative overflow-hidden rounded-3xl bg-white border border-gray-200 shadow-lg mb-8">
  <div
    className="absolute top-0 left-0 h-full w-2"
    style={{ backgroundColor: "#1392d3" }}
  />

  <div className="p-4 pl-8">
    <div className="flex flex-wrap items-center justify-between gap-6">
      <div className="flex items-center gap-5">
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3">
          <img
            src="/Icons/Curate-logoq.png"
            alt="Company Logo"
            className="w-16 h-16 object-contain"
          />
        </div>

        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Accounting Dashboard 
          </h1>

       <p className="text-gray-500 mt-2">
  Monitor financial transactions, revenue, expenses, advances, and accounting operations in real time.
</p>

       
        </div>
      </div>

      <div className="hidden md:flex gap-3">
       

            <button
            onClick={() => router.back()}
              className="flex cursor-pointer items-center gap-2 w-full sm:w-auto justify-center px-4 py-2 bg-gradient-to-br from-[#00A9A5] to-[#005f61] hover:from-[#01cfc7] hover:to-[#00403e] text-white rounded-xl font-semibold shadow-lg transition-all duration-150"
            >
              DashBoard
            </button>
      </div>
    </div>
  </div>
</div>
  <SessionExpiredPopup
          isOpen={LoginEmailPop}
          logoSrc="/Icons/Curate-logoq.png"
          onClose={() => setLoginEmailPop(false)}
               onRefresh={() =>  window.location.href = "/"}
          onLoginAgain={() => {
            localStorage.removeItem("UserId");
           router.push("/login")
          }
          }
        />
                
{isNavigating && (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-sm">
    <div className="relative bg-white rounded-2xl shadow-2xl px-8 py-7 flex flex-col items-center gap-4 min-w-[280px]">

      {/* Close Button */}
      <button
        onClick={() => setIsNavigating(false)}
        className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition"
        aria-label="Close loading overlay"
        title="Close"
      >
        ✕
      </button>

      {/* Loading Spinner */}
      <div className="h-12 w-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />

      {/* Loading Message */}
      <div className="text-center">
        <p className="text-base font-semibold text-gray-800">
          {loadingMessage}
        </p>

        <p className="text-sm text-gray-500 mt-1">
          Please wait while we load your page.
        </p>
      </div>

    </div>
  </div>
)}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
                    
                      <PermissionDeniedPopup
                              open={showPermissionPopup}
                              onClose={() => setShowPermissionPopup(false)}
                            />
              {tabs.map((tab: any, index) => (
                <div
                  className="cursor-pointer"
                  key={tab.name}
                  onClick={
                    () => { if (tab.name !== "Call Enquiry") { Switching(tab.name) } }
                  }
                >

                  <div
                    key={tab.name}
                    className="flex flex-col items-center cursor-pointer hover:shadow-lg justify-center bg-white rounded-xl shadow-md border border-gray-100 p-3 sm:p-1 transition-transform hover:scale-[1.05]"
                  >

                    <div
                      className={`w-10 h-10 flex items-center justify-center rounded-full shadow-md ${tab.bg}`}
                    >
                      <tab.icon size={20} className="text-white" />
                    </div>


                    <p
                      className="mt-2 sm:mt-3 text-xs sm:text-sm hover:underline font-semibold cursor-pointer text-gray-900 text-center"
                      onClick={
                        () => { if (tab.name === "Call Enquiry") { Switching(tab.name) } }
                      }
                    >
                      {tab.name}
                    </p>



                    <div className="relative group inline-block">
                      <h2 className="text-base sm:text-lg font-bold text-gray-700 mt-1 cursor-pointer">
                        {tab.count || 0}
                      </h2>
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-max max-w-xs rounded-md bg-gray-800 text-white text-[10px] px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none whitespace-nowrap text-center">
                        {tab.count > 0
                          ? `${tab.count.toLocaleString()} ${tab.name} processed this month 📊`
                          : "No payments processed this month ❌"}
                      </div>
                    </div>



                    <div className="mt-2 flex flex-wrap justify-center gap-2">
              

                      {tab.name === "Call Enquiry" && (
                        <div className="flex items-center gap-2">
                          {/* <button
                        type="button"
                          onClick={UpdateNewLead}
                          className="rounded-md cursor-pointer text-xs px-2 py-1
      bg-gradient-to-r from-blue-400 to-blue-500
      text-white font-medium
      hover:from-teal-400 transition"
                        >
                          + New Lead
                        </button> */}

                    
                        </div>
                      )}

                    </div>
                  </div>
                </div>

              ))}
            </div>
            </div>
    )
}