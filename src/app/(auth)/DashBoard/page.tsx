"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  User,
  Bell,
  LogOut,
  Search,
  Calendar,
  IndianRupee,
  UserPlus,
  UserX,
  Eye,
  Wallet,
  Building2,
  FileCheck,
  FileText,
  GraduationCap,
  Users,
  FileClock,
  ReceiptIndianRupee,
  BellRing,
  ClipboardCheck,
  CircleUser,
  HelpCircle,
  Settings,
  Shield,
  Minimize2,
  Share2,
  Info,
  MessageSquare,
  BookOpen,
  Phone,
  CalendarDays,
  UserCog,
} from "lucide-react";
import { v4 as uuidv4 } from 'uuid';

import { useDispatch, useSelector } from "react-redux";
import {
  CurrentLoginUser,
  mapEnquiryToForm,
  Refresh,
  setUsers,
  Update_Main_Filter_Status,
  UpdateClient,
  UpdatedDashBoardNumbers,
  UpdateRefresh,
  UpdateTabAccess,
  UpdateTimeStamp,
  UpdateUserInformation,
  UpdateUserType,
} from "@/Redux/action";
import { CallEnquiryRegistration, GetDashboardStats, GetDeploymentInfo, GetInvoiceInfo, GetRegidterdUsers, GetTimeSheetInfo, GetUserInformation, GetUsersFullInfo, PostCallEnquiryNotification, UpdateNotIntrestInformation } from "@/Lib/user.action";


type DashboardView = "home" | "admin";



import { UserCheck } from "lucide-react";
import { filterColors, Health_Card, healthcareServices, healthcareServicesforCallEnquiry, hyderabadAreas, hyderabadAreasforcallEnquiry, IndianLanguages, IndianStates, LeadSources, rosterStaffList, sectionItems, StaffEmails, TAB_ACCESS_CONTROL } from "@/Lib/Content";

import PermissionDeniedPopup from "@/Components/Permission/page";
import ProfileDrawer from "@/Components/ProfileView/page";
import MarkAttendance from "@/Components/EmployAttendence/page";
import axios from "axios";
import PostExpense from "@/Components/Expences/page";
import StaffNotificationModal from "@/Components/CallEnquiryNotification/page";
import { tr } from "framer-motion/client";
import ReferralPopup from "@/Components/ReferalPopup/page";
import { title } from "process";
import SubheadingPop from "@/Components/Sunheading/page";
import SessionExpiredPopup from "@/Components/LoginSesion/page";
import { usePathname, useRouter } from "next/navigation";
import { useDashboardNavigation } from "@/Components/Navigation/page";
import UserTableList from "@/Components/NewAdminPannel/page";
import SkillManagement from "@/Components/SkillManagement/page";
import SalarySlip from "@/Components/SalarySlip/page";
import SundayDutyRoster from "@/Components/Roaster/page";


const DOCUMENT_KEYS = [
  "AadharAttachmentURL",
  "PANAttachmentURL",
  "BankProofURL",
  "CompanyPANAttachmentURL",
  "VideoFileURL",
  "CertificateURL",
];





export default function Dashboard() {
  const router = useRouter()
    const dispatch = useDispatch();
    const [activeView, setActiveView] = useState<DashboardView>("home");
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const updatedRefreshCount = useSelector((afterEach: any) => afterEach.updatedCount);
  const [isManagement, setIsManagement] = useState<boolean | null>(null);
  const [OtherArea, setOtherArea] = useState<any>("")
  const [LoginEmailPop,setLoginEmailPop]=useState(false)
  const [ShowSideHeadingsPopuo,setShowSideHeadingsPopuo]=useState(false)
  const [showReferalPopup, setshowReferalPopup] = useState(false)
  const [NotificationStatus, setNotificationStatus] = useState('')
  const [DailyChargeType, setDailyChargeType] = useState(true)
  const [MonthlyChargeType, setMonthlyChargeType] = useState(false)
  const [ShowNotification, setShowNotification] = useState(false)
  const [DiscountStatus, SetDiscountStatus] = useState(true)
  const [showAccessDenied, setShowAccessDenied] = useState(false);
  const [Team,SetTeam]=useState<any>("")
  const [showCallEnquiry, setShowCallEnquiry] = useState(false);
  const [EnquiryMessage, setEnquiryMessage] = useState<any>(null)
  const [showPermissionPopup, setShowPermissionPopup] = useState(false);
  const [ProfileName, SetProfileName] = useState<any>("")
  const [openProfile, setOpenProfile] = useState(false);
  const [AttendeceView, setAttendeceView] = useState(false)
  const [showDutyRoster, setShowDutyRoster] = useState(false);
  const [openExpense, setOpenExpense] = useState<any>(false)
  const [compliteInfo, setcompliteInfo] = useState<any>()
  const [showProfileOptions, setShowProfileOptions] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [BechListInfo, setBechListInfo] = useState<any>()
  const [loading, setLoading] = useState<boolean>(true);
  const [benchSource, setBenchSource] = useState<any>(null);
  const [value, setValue] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [languageInput, setLanguageInput] = useState("");
  const [languageOptions, setLanguageOptions] = useState<string[]>([]);
  const [showLeadSuggestions, setShowLeadSuggestions] = useState(false);
    const [showCurateLeadSuggestions, setCurateShowLeadSuggestions] = useState(false);

  const [showExtra, setShowExtra] = useState(false);
const [loadingMessage, setLoadingMessage] = useState<any>("");

  const options = ["Stay In", "Long Day", "Long Night"];
    const Weightoptions = ["Actual", "Reported", "Estimated"];
  const [filteredLeads, setFilteredLeads] = useState<string[]>([])
  const ImportedInformationOfCallEnquiry = useSelector((state: any) => state.NotificationCallEnquiryInformation)
   const loggedInEmail = useSelector((state: any) => state.LoggedInEmail)
  const [showServiceSuggestions, setShowServiceSuggestions] = useState(false);
const [showSkillsView, setSkillsView] = useState(false);
const [showSalarySlipView, setSalarySlipView] = useState(false);


  const [EnquiryForm, setEnquiryForm] = useState<any>({
    title: "",
    Patienttitle: "",
    ClientName: "",
    patientName: "",
    ClientContact: '',
    ClientEmail: '',
    patientAge: "",
    patientGender: '',
    clientGender: "",
    HCPPreferGender: "",
    NewLead: "",
    CurateNewLead: '',
    PreferredLanguage: "",
    ClientArea: '',
    ClientNote: "",
    serviceCharges: "",
    MonthlyServiceCharge: "",
    ServiceType: "",
    patientHealthCard: "",
    ExpectedService: "",
    Reasonforservice: "",
    ClientStatus: "",
    patientWeight: '',
    WeightReport: '',
    HeightReport :"",
    patientHeight : '',
    WorkingHours: "",
    WorkType: "",
    ExtraWorkingHours: "",
    ExtraWorkType: "",
     houseNumber: "",
  addressLine1: "",
  addressLine2: "",
  serviceState: "",
  Team:""
  })
  const [showHealthCardSuggestions, setShowHealthCardSuggestions] =
    useState(false);
  const [DiscountPrice, setDiscountPrice] = useState<any>(1500)

  const [ClientDiscount, SetClientDiscount] = useState<any>(0)
const ProfileInformation=useSelector((state:any)=>state.Useriinformation)
  const stats=useSelector((state:any)=>state.DashBoardCount)

  const DASHBOARD_CACHE_KEY = "dashboardStats";
  const CACHE_TTL = 20 * 60 * 1000;

  const BENCH_CACHE_KEY = "benchListInfo";
  const BENCH_CACHE_TTL = 20 * 60 * 1000;
  const pathname = usePathname();
const [authenticatedUser, setAuthenticatedUser] = useState<any>(null);

const run = useCallback(async () => {
  setLoading(true);

  try {
    // Verify server-side session
    const { data } = await axios.get("/api/auth/me");

    if (!data?.success || !data?.user) {
      router.replace("/sign-in");
      return;
    }

    const user = data.user;

    setAuthenticatedUser(user);
    dispatch(UpdateTabAccess(user));

    // Common information for both account types
    dispatch(CurrentLoginUser(user.email));
    SetProfileName(user.name);

    // Registration-specific dashboard data
    if (user.accountType === "registration") {
      const statsRes = await GetDashboardStats(user.email);

      if (!statsRes?.success) {
        throw new Error("Unable to load dashboard statistics");
      }

      dispatch(UpdatedDashBoardNumbers(statsRes.data));
    }

    // Staff-specific dashboard initialization
    if (user.accountType === "staff") {
      

      // Do not call the Registration-only statistics API here.
      // Load staff dashboard data through a Staff-compatible API
      // when that API is ready.
    }

  } catch (error) {
    console.error("Dashboard initialization failed:", error);

    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401
    ) {
      localStorage.removeItem("UserId");
      router.replace("/sign-in");
    }
  } finally {
    setLoading(false);
  }
}, [dispatch, router]);



useEffect(() => {
  void run();
}, [run, updatedRefreshCount]);
useEffect(() => {
  setIsNavigating(false);
}, [pathname]);
useEffect(() => {
  [
    "/PDRView",
    "/Communication",
    "/PaymentsInfo",
    "/SubAccountings",
    "/Notifications",
    "/UserTypeRegistration",
    "/VendorsPanel",
    "/Documents",
    "/HostelAttendence",
    "/Employes",
    "/Quality",
    "/CompanyPolicy",
    "/Training",
    "/OTPValidation",
    "/StaffAttendece",
  ].forEach((route) => router.prefetch(route));
}, []);
  // useEffect(() => {
  //   let mounted = true;

  //   const run = async () => {
  //     const userId = localStorage.getItem("UserId");

  //     if (userId) {
  //       const user = await GetUserInformation(userId);
  //      
  //       if (mounted && user?.Email) {
  //         dispatch(CurrentLoginUser(user.Email));
  //         SetProfileName(user.FirstName)
  //         SetPasswordValues(user?.PasswordValue)
  //       }
  //     }

  //     const cachedStats = localStorage.getItem(DASHBOARD_CACHE_KEY);
  //     const cachedBench = localStorage.getItem(BENCH_CACHE_KEY);

  //     let statsValid = false;
  //     let benchValid = false;

  //     // Dashboard Cache
  //     if (cachedStats) {
  //       const { data, timestamp } = JSON.parse(cachedStats);

  //       if (Date.now() - timestamp < CACHE_TTL) {
  //         setStats(data);
  //         statsValid = true;
  //       }
  //     }

  //     // Bench Cache
  //     if (cachedBench) {
  //       const { data, timestamp } = JSON.parse(cachedBench);

  //       if (Date.now() - timestamp < BENCH_CACHE_TTL) {
  //         setBenchSource(data);
  //         benchValid = true;
  //       }
  //     }

  //     // If both cached stop API calls
  //     if (statsValid && benchValid) {
  //       setLoading(false);
  //       return;
  //     }

  //     try {
  //       const [statsRes, benchRes] = await Promise.all([
  //         GetDashboardStats(),
  //         GetUsersFullInfo(),
  //       ]);

  //       if (!mounted) return;

  //       if (statsRes?.success) {
  //         setStats(statsRes.data);

  //         localStorage.setItem(
  //           DASHBOARD_CACHE_KEY,
  //           JSON.stringify({
  //             data: statsRes.data,
  //             timestamp: Date.now(),
  //           })
  //         );
  //       }

  //       // Bench Users
  //       const benchUsers =
  //         Array.isArray(benchRes) ? benchRes : benchRes?.data ?? [];

  //       if (benchUsers.length > 0) {
  //         setBenchSource(benchUsers);

  //         localStorage.setItem(
  //           BENCH_CACHE_KEY,
  //           JSON.stringify({
  //             data: benchUsers,
  //             timestamp: Date.now(),
  //           })
  //         );
  //       }

  //       setLoading(false);
  //     } catch (error) {
  //       console.error("Dashboard Load Error:", error);
  //       setLoading(false);
  //     }
  //   };

  //   run();

  //   return () => {
  //     mounted = false;
  //   };
  // }, []);

  // useEffect(() => {
  
  //   if (ImportedInformationOfCallEnquiry) {



  //     const mapped = mapEnquiryToForm(ImportedInformationOfCallEnquiry);

  //     setEnquiryForm((prev: any) => ({
  //       ...prev,
  //       ...mapped
  //     }));

  //     setShowCallEnquiry(true);
     
  //   }
  // }, [ImportedInformationOfCallEnquiry]);





  const BenchList = useMemo(() => {
    if (!benchSource) return [];

    return benchSource
      .map((e: any) => e?.HCAComplitInformation)
      .filter(Boolean)
      .map((u: any) => ({
        userId: u.UserId,
        FirstName: u.HCPFirstName,
        Contact: u.HCPContactNumber,
        userType: u.userType,
        Status: u.Status,
        CurrentStatus: u.CurrentStatus,
      }))
      .filter(
        (u: any) =>
          ["healthcare-assistant", "HCA", "HCP", "HCPT"].includes(u.userType) &&
          !u.Status?.includes("Assigned") &&
          !["Sick", "Leave", "Terminated"].includes(u.CurrentStatus)
      );
  }, [benchSource]);


  const handleChange = (e: any) => {

    try {
      const name = e.target.name
      const value = e.target.value
      setEnquiryForm({ ...EnquiryForm, [name]: value })
    } catch (err: any) {

    }
  }

  const tabs = useMemo(
    () => [
      {
        name: "Call Enquiry",
        count: stats.registeredUsers,
        icon: Phone,
        bg: "bg-blue-500",
      },
      {
        name: "Deployment",
        count: stats.deployedLength,
        icon: Calendar,
        bg: "bg-pink-500",
      },
      {
        name: "Staff Attendance",
        count: 0,
        icon: UserCheck,
        bg: "bg-green-500",
      },
      {
        name: "Staff Management",
        count: 0,
        icon: UserCog,
        bg: "bg-teal-500",
      },
      
     
      {
        name: "Accounts",
        count: stats.AccountsCout,
        icon: Wallet,
        bg: "bg-purple-500",
      },
      {
        name: "HCP List",
        count: stats.hcpListCount,
        icon: Users,
        bg: "bg-red-500",
      },{
  name: "Communication",
  count: stats.communicationCount, 
  icon: MessageSquare,
  bg: "bg-violet-500",
},
      {
        name: "OTP Validation",
        count: 0,
        icon: Shield,
        bg: "bg-indigo-500",
      },
      {
        name: "Pending PDR",
        count: stats.pendingPdrCount,
        icon: FileClock,
        bg: "bg-cyan-500",
      },
      // {
      //   name: "Vendors",
      //   count: stats.vendorsCount,
      //   icon: Building2,
      //   bg: "bg-indigo-500",
      // },
      // {
      //   name: "Training",
      //   count: 0,
      //   icon: GraduationCap,
      //   bg: "bg-emerald-500",
      // },
      {
        name: "HCP Missing Document",
        count: stats.documentComplianceCount,
        icon: FileCheck,
        bg: "bg-amber-500",
      },
      {
        name: "Registration",
        count: stats.registrationCount,
        icon: FileText,
        bg: "bg-fuchsia-500",
      },
     
      {
        name: "Notifications",
        count: stats.Notifications,
        icon: BellRing,
        bg: "bg-sky-500",
      },
      {
  name: "Quality",
  count: stats.Quality,
  icon: ClipboardCheck,
  bg: "bg-emerald-500",
},
{
  name: "Company Policy",
  count: stats.CompanyPolicy,
  icon: FileText,
    bg: "bg-teal-800",
},
  {
      name: "Training and Knowledge",
      count: stats.trainingCount,
      icon: GraduationCap,
      bg: "bg-emerald-500",
    },
   
      // {
      //   name: "Hostel Attendance",
      //   count: stats.hostelAttendanceCount,
      //   icon: ClipboardCheck,
      //   bg: "bg-green-600",
      // },
      // {
      //   name: "Employees",
      //   count: stats.Employs,
      //   icon: UserCheck,
      //   bg: "bg-teal-500",
      // },
    ],
    [stats]
  );

  const UpdateCallEnquiry = async () => {
    setEnquiryMessage("Please Wait.....")
   if (!EnquiryForm.ClientName || !EnquiryForm.patientName || !EnquiryForm.ClientContact) {
  alert("Please Enter Client Name, Patient Name & Contact")
  setEnquiryMessage("")
  return
}
    if(EnquiryForm.serviceState===""){
      alert("Please Enter Service State")
      setEnquiryMessage("")
      return
    }
     if(EnquiryForm.Team===""){
      alert("Please Select Team")
      setEnquiryMessage("")
      return
    }
    if(EnquiryForm.serviceCharges===""){
      alert("Please Enter Service Charges")
      setEnquiryMessage("")
      return
    }


    try {
      if (!EnquiryForm.ClientStatus) {
        setEnquiryMessage("Pleae Update Call Enquiry Status")
        return
      }

      const isPatient =
        EnquiryForm.ClientStatus === "Waiting List" ||
        EnquiryForm.ClientStatus === "Lost";



      const generatedUserId = uuidv4()
      const payload: any = {
        userType: isPatient ? "patient" : "CallEnquiry",
        userId: generatedUserId,
        title: EnquiryForm.title || "",
        Patienttitle: EnquiryForm.Patienttitle || "",
        FirstName: `${ EnquiryForm.title} ${EnquiryForm.ClientName}` || "",
        ContactNumber: EnquiryForm.ClientContact || "",
        Email: EnquiryForm.ClientEmail || "",
        patientName: `${EnquiryForm.Patienttitle} ${EnquiryForm.patientName}` || "",
        patientAge: EnquiryForm.patientAge || "",
        patientWeight: EnquiryForm.patientWeight || '',
        WeightReport: EnquiryForm.WeightReport || '',
        patientHeight : EnquiryForm.patientHeight || '',
        HeightReport  : EnquiryForm.HeightReport || '',
        
        patientGender: EnquiryForm.patientGender || "",
        clientGender: EnquiryForm.clientGender || "",
        HCPPreferGender: EnquiryForm.HCPPreferGender || "",
        PreferredLanguage: EnquiryForm.PreferredLanguage || "",
        NewLead: EnquiryForm.NewLead || '',
        CurateNewLead: EnquiryForm.CurateNewLead || '',
         HouseNumber:EnquiryForm.houseNumber|| "",
  AddressLine1:EnquiryForm.addressLine1|| "",
  AddressLine2:EnquiryForm.addressLine2|| "",
        Location: EnquiryForm.ClientArea || "",
        ServiceType: EnquiryForm.ServiceType || "",
        HealthCard: EnquiryForm.patientHealthCard || "",
        ClientStatus: EnquiryForm.ClientStatus || "Save",
        ExpectedService: EnquiryForm.ExpectedService || "",
        ReasonForService: EnquiryForm.Reasonforservice || "",
        MonthlyServiceCharge: EnquiryForm.MonthlyServiceCharge || "",
        serviceCharges: EnquiryForm.serviceCharges || "",
        ClientNote: EnquiryForm.ClientNote || "",
        RegistrationFee: DiscountPrice - ClientDiscount,
        WorkingHours: EnquiryForm.WorkingHours,
        WorkType: EnquiryForm.WorkType,
        ExtraWorkingHours: EnquiryForm.ExtraWorkingHours,
        ExtraWorkType: EnquiryForm.ExtraWorkType,
        serviceState: EnquiryForm.serviceState || "Telangana",
        Team: EnquiryForm.Team ||"1"
      };
      const registrationResult = await CallEnquiryRegistration(payload);

      if (registrationResult.success === true&&EnquiryForm.ClientStatus!=="Send") {
        setEnquiryMessage("Client Enquiry Registered Successfully, Please Wait Navigating to Call Enquiry DashBoard !");
          const userId = localStorage.getItem("UserId");
    const { data: result } = await axios.post(
           "/api/AdminPageInfo",
           {
             userId,
             refreshType: "registeredUsers",
           }
         );
         const {
      profile,
      registeredUsers,
      fullInfo,
      deployedLength,
    } = result.data;
     dispatch( setUsers(registeredUsers))

        //         if((EnquiryForm.ClientStatus!="Waiting List")||(EnquiryForm.ClientStatus!="Lost")){
        // setShowNotification(true)
        //         }
if(EnquiryForm.ClientStatus!=="Send"){
 setTimeout(() => {
          setShowCallEnquiry(false);
          dispatch(Update_Main_Filter_Status('Call Enquiry'));
          dispatch(UpdateUserType("patient"));
         setActiveView("home")
          dispatch(Refresh("New Call Enquiry Added  Successfully"));
          
        }, 1500);
      }

}

if(registrationResult.success === true&&EnquiryForm.ClientStatus==="Send"){
  setEnquiryMessage("Call Enquiry Saved  Successfully!, Please Sent Notification To Respective Staff !");
   setShowNotification(true);
    const userId = localStorage.getItem("UserId");
    const { data: result } = await axios.post(
           "/api/AdminPageInfo",
           {
             userId,
             refreshType: "registeredUsers",
           }
         );
         const {
      profile,
      registeredUsers,
      fullInfo,
      deployedLength,
    } = result.data;
     dispatch( setUsers(registeredUsers))
}

    } catch (err: any) {

    }
  }


  //   const loadUsers =  () => {
  //   const users = BechListInfo
  //   const filterProfilePic = users.map(
  //     (each: any) => each?.HCAComplitInformation ?? {}
  //   );

  //   const Finel = filterProfilePic.map((each: any) => ({
  //     id: each.UserId,
  //     FirstName: each.HCPFirstName,
  //     AadharNumber: each.HCPAdharNumber,
  //     Age: each.Age,
  //     userType: each.userType,
  //     Location: each["Permanent Address"] || "",
  //     Email: each.HCPEmail,
  //     Contact: each.HCPContactNumber,
  //     CurrentStatus: each.CurrentStatus,
  //     userId: each.UserId,
  //     VerificationStatus: each.VerificationStatus,
  //     DetailedVerification: each.FinelVerification,
  //     EmailVerification: each.EmailVerification,
  //     ClientStatus: each.ClientStatus,
  //     Status: each.Status,
  //     provider: each.provider,
  //     payTerms: each.payTerms,
  //   }));

  //   const HCA_List = Finel.filter((each: any) => {
  //     const typeMatch = ["healthcare-assistant", "HCA", "HCP", "HCPT"].includes(
  //       each.userType
  //     );

  //     const isNotAssigned =
  //       !each.Status?.some((s: string) => s === "Assigned");

  //     const isValidCurrentStatus =
  //       !["Sick", "Leave", "Terminated"].includes(each.CurrentStatus);

  //     return typeMatch && isNotAssigned && isValidCurrentStatus;
  //   });

  //   return HCA_List;
  // };
  //   const { data: BenchList = [], isLoading } = useSWR(
  //   BechListInfo ? "bench-list" : null,
  //   loadUsers,
  //   { revalidateOnFocus: false }
  // );

  const handleAreaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;


    setValue(text);
    setEnquiryForm((prev: any) => ({
      ...prev,
      ClientArea: text,
    }));

    if (!text.trim()) {
      setSuggestions([]);
      return;
    }

    const filtered = hyderabadAreasforcallEnquiry.filter(area =>
      area.toLowerCase().includes(text.toLowerCase())
    );

    setSuggestions(filtered);
  };

  const selectArea = (area: string) => {
    setValue(area);
    setEnquiryForm((prev: any) => ({
      ...prev,
      ClientArea: area,
    }));
    setSuggestions([]);
  };


  const handleLanguageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setLanguageInput(text);
    setEnquiryForm((prev: any) => ({
      ...prev,
      PreferredLanguage: text,
    }));

    if (!text.trim()) {
      setLanguageOptions([]);
      return;
    }

    setLanguageOptions(
      IndianLanguages.filter(lang =>
        lang.toLowerCase().includes(text.toLowerCase())
      )
    );
  };

  const selectLanguage = (lang: string) => {
    setLanguageInput(lang);
    setEnquiryForm((prev: any) => ({
      ...prev,
      PreferredLanguage: lang,
    }));
    setLanguageOptions([]);
  };


  const RoutToAdminPage = (A: string) => {
    dispatch(Update_Main_Filter_Status(A));
    dispatch(UpdateUserType("patient"));
    router.replace("/AdminPage");
  };

  const navigateToRegistration = () => {
    router.replace("/UserTypeRegistration");
  };

  const navigateToHCPList = () => {
    dispatch(Update_Main_Filter_Status("HCP List"));
    dispatch(UpdateUserType("healthcare-assistant"));
    router.replace("/AdminPage");
  };

  const navigateToPDRView = () => {
    router.replace("/PDRView");
  };

  const navigateToVendors = () => {
    router.replace("/VendorsPanel");
  };

  const navigateToDocuments = () => {
    router.replace("/Documents");
  };

  const navigateToInvoices = () => {
    router.replace("/Invoices");
  };

  const navigateToHostel = () => {
    router.replace("/HostelAttendence")
  }

  const navigateToEmployes = () => {
   



    if (isManagement === false) {
      setShowAccessDenied(true);
      return;
    }

    if (isManagement === true) {
      router.replace("/Employes")
    }


  }

  const navigateToPayments = () => {
    router.replace("/Payments")
  }

  // const Switching = (A: string) => {
  //   switch (A) {
  //     case "Client Enquiry":
  //     case "Deployment":
  //     case "Timesheet":
  //       return RoutToAdminPage(A);

  //     case "Registration":
  //       return navigateToRegistration();

  //     case "HCP List":
  //       return navigateToHCPList();

  //     case "Pending PDR":
  //       return navigateToPDRView();

  //     case "Vendors":
  //       return navigateToVendors();

  //     case "Document Compliance":
  //       return navigateToDocuments();

  //     case "Invoices":
  //       return navigateToInvoices();

  //     case "Hostel Attendance":
  //       return navigateToHostel();
  //     case "Employees":
  //       return navigateToEmployes();
  //     case "Payments":
  //       return navigateToPayments();

  //     default:
  //       return;
  //   }
  // };


const normalizeTab = (value: string) => {
  const normalized = value.toLowerCase().replace(/[^a-z0-9]/g, "");

  const aliases: Record<string, string> = {
    staffattendece: "staffattendance",
    staffattendance: "staffattendance",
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







// const routeMap = {
//     "Call Enquiry": () => {
//       dispatch(Update_Main_Filter_Status("Call Enquiry"));
//       dispatch(UpdateUserType("patient"));
//       router.replace("/AdminPage");
//     },

//     Deployment: () => {
//       dispatch(Update_Main_Filter_Status("Deployment"));
//       dispatch(UpdateUserType("patient"));
//       router.replace("/AdminPage");
//     },

//     Timesheet: () => {
//       dispatch(Update_Main_Filter_Status("Timesheet"));
//       dispatch(UpdateUserType("patient"));
//       router.replace("/AdminPage");
//     },

//     "HCP List": () => {
//       dispatch(Update_Main_Filter_Status("HCP List"));
//       dispatch(UpdateUserType("healthcare-assistant"));
//       router.replace("/AdminPage");
//     },

//     Communication: () => router.replace("/Communication"),
//     Registration: () => router.replace("/UserTypeRegistration"),
//     Vendors: () => router.replace("/VendorsPanel"),
//     Accounts: () => router.replace("/SubAccountings"),
//     Notifications: () => router.replace("/Notifications"),
//     Payments: () => router.replace("/PaymentsInfo"),
//     "Pending PDR": () => router.replace("/PDRView"),
//     "Document Compliance": () => router.replace("/Documents"),
//     "Hostel Attendance": () => router.replace("/HostelAttendence"),
//   };



const adminTabs: Record<string, "patient" | "healthcare-assistant"> = {
  "Call Enquiry": "patient",
  Deployment: "patient",
  Timesheet: "patient",
  "HCP List": "healthcare-assistant",
};

const pageRoutes: Record<string, string> = {
  "Pending PDR": "/PDRView",
  Communication: "/Communication",
  Payments: "/PaymentsInfo",
  Accounts: "/SubAccountings",
  Notifications: "/Notifications",
  Registration: "/UserTypeRegistration",
  
  Vendors: "/VendorsPanel",
  "Document Compliance": "/Documents",
  "Hostel Attendance": "/HostelAttendence",
  Employees: "/Employes",
  Quality:"/Quality",
  "HCP Missing Document":"/Documents",
  "Company Policy": "/CompanyPolicy",
  "Training and Knowledge": "/Training",
  "OTP Validation": "/OTPValidation",
  "Staff Attendance": "/StaffAttendece",
  "Staff Management": "/StaffManagement"
 
};

const Switching = (tab: string) => {
if (!authenticatedUser) {
  router.replace("/sign-in");
  return;
}

  if (!canAccessTab(tab, loggedInEmail)) {
    setShowPermissionPopup(true);
    return;
  }

  setIsNavigating(true);
  setLoadingMessage(`Opening ${tab}...`);

  if (pageRoutes[tab]) {
    router.push(pageRoutes[tab]);

    return;
  }
  if (adminTabs[tab]) {
    dispatch(Update_Main_Filter_Status(tab));
    dispatch(UpdateUserType(adminTabs[tab]));
  
    setActiveView("admin");
   
    return;
  }


  // Hide the loading screen if no route exists
  setIsNavigating(false);
};


const SubmitExpense = async (formData: any) => {
  try {
    

    const response = await axios.post("/api/expenses", formData);

    const result = response.data;

    if (!result?.success) {
      throw new Error(result?.message || "Expense submission failed.");
    }

    alert("Expense submitted successfully!");
    setOpenExpense(false);

    return {
      success: true,
      message: result.message || "Expense submitted successfully.",
      data: result.data ?? null,
      expenseId: result.expenseId ?? null,
    };

  } catch (error: unknown) {
    console.error("Submit Expense Error:", error);

    if (axios.isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ||
        (!error.response
          ? "Network error. Please check your internet connection."
          : "Unable to submit expense. Please try again.")
      );
    }

    throw new Error(
      error instanceof Error
        ? error.message
        : "Something went wrong while submitting expense."
    );
  }
};


  const PostNotificationInfo = async (Emails: string[]) => {
    try {
      setNotificationStatus("Please Wait.....")
      const RegistrationFee = DiscountPrice - ClientDiscount
      const PostinNotification: any = await PostCallEnquiryNotification(EnquiryForm, [...Emails,"admin@curatehealth.in"], RegistrationFee)



      if (PostinNotification.success) {
        setNotificationStatus("Notification Send Succesfully")
        setTimeout(() => {
          setNotificationStatus("")
          setShowCallEnquiry(false)
          setShowNotification(false);
        }, 2000);

      }
    } catch (err: any) {

    }
  }


  const UpdateIrralaventInfo = async () => {

    try {
      setEnquiryMessage("Please Wait....")
      if (EnquiryForm.ClientName === "" && EnquiryForm.patientName === "" && EnquiryForm.ClientContact === "") {
        alert("Please Enter Client & Patient Name")
        setEnquiryMessage("")
        return
      }
      const result: any = await UpdateNotIntrestInformation(EnquiryForm);
      setEnquiryMessage(result.message);
      dispatch(Refresh(result.message))
      setEnquiryForm({
        ClientName: "",
        patientName: "",
        ClientContact: '',
        ClientEmail: '',
        patientAge: "",
        patientGender: '',
        HCPPreferGender: "",
        NewLead: "",
        CurateNewLead: '',
        PreferredLanguage: "",
        ClientArea: '',
        ClientNote: "",
        serviceCharges: "",
        MonthlyServiceCharge: "",
        ServiceType: "",
        patientHealthCard: "",
        ExpectedService: "",
        Reasonforservice: "",
        ClientStatus: "",
        patientWeight: '',
      })
      setTimeout(() => { setEnquiryMessage(""); setShowCallEnquiry(false) }, 2000)
      return;
    } catch (err: any) {

    }
  }


  const UpdateNewLead = async () => {
    router.prefetch("/NewLead");
    router.replace("/NewLead");
  };

  const handleLogout = async () => {
    localStorage.removeItem("UserId");
    router.prefetch("/");
    router.replace("/");
  };

  const ShowDompleteInformation = async (userId: any, ClientName: any) => {
    if (userId) {
      dispatch(UpdateClient(ClientName));
      dispatch(UpdateUserInformation(userId));
      dispatch(UpdateUserType("patient"));
      router.replace("/UserInformation");
    }
  };

  const NavigatetoFullHCPlIST = () => {
    dispatch(Update_Main_Filter_Status("HCP List"));
    dispatch(UpdateUserType("healthcare-assistant"));

    router.replace("/AdminPage");
  };

const loadHolidayRoster = async (
  month: number,
  year: number
) => {
  try {
    const response = await axios.get("/api/HolidayRoster", {
      params: { month, year },
      timeout: 15000,
    });

    if (!response.data?.success) {
      throw new Error(
        response.data?.message || "Unable to load roster."
      );
    }

    return {
      entries: response.data.entries ?? [],
      revision: response.data.revision ?? 0,
    };
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message ||
      error.message ||
      "Unable to load holiday roster."
    );
  }
};


  return (
      <div className="min-h-screen">
        {isLoggingOut && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-white/90"
            role="status"
            aria-live="polite"
          >
            <div className="flex flex-col items-center gap-3 text-gray-700">
              <span className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-teal-600" />
              <span className="text-sm font-medium">Logging out...</span>
            </div>
          </div>
        )}
        <SundayDutyRoster
          isOpen={showDutyRoster}
          onClose={() => setShowDutyRoster(false)}
           staffList={rosterStaffList}
          onLoad={loadHolidayRoster}
          onSave={async (_month, _year, _entries, revision) => revision}
        />
        {activeView === "home" ?
    <div >
      {showSkillsView?<SkillManagement Hide={(A:any)=>setSkillsView(A)}/>:showSalarySlipView?<SalarySlip Hide={(A:any)=>setSalarySlipView(A)}/>:
      <div className="flex min-w-0 flex-1 flex-col">

        <header className="flex flex-wrap justify-between items-center bg-gray-400 text-white px-4 sm:px-6 py-3 shadow-md gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/Icons/Curate-logo.png" alt="logo" className="w-8 h-8" />
            <h1 className="text-[15px] truncate font-normal">
              Hi {ProfileName || "Admin"} – Welcome to Admin Dashboard.
            </h1>
           

          </div>


          <div className="flex items-center gap-3 sm:gap-5 w-full sm:w-auto justify-between sm:justify-end">

            <div className="flex items-center bg-gray-800 px-2 sm:px-3 py-1 rounded-lg flex-1 sm:flex-none">
              <Search size={18} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                className="bg-transparent outline-none text-sm px-2 text-white w-full"
              />
            </div>


            <button type="button" className="relative">
              <Bell size={22} onClick={()=>router.push("/TestEnv")}/>
              <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
            </button>


            <div className="relative inline-block">


              <div className="relative inline-block group">

                {/* Profile Button */}
                <button
                  type="button"
                  onClick={() => setShowProfileOptions(prev => !prev)}
                  className="
      flex items-center gap-2
      px-2 py-1
      rounded-xl
      bg-gradient-to-br from-[#00A9A5] to-[#005f61]
      hover:from-[#01cfc7] hover:to-[#00403e]
      focus:outline-none
      cursor-pointer
    "
                >
                  <CircleUser size={18} className="text-gray-200" />

                  <div className="hidden sm:flex flex-col items-start leading-tight">
                    <span className="text-sm font-semibold text-white">
                      {ProfileName || "Admin"}
                    </span>
                  </div>
                </button>

                {/* Bottom Tooltip */}
                <div
                  className="
      absolute left-1/2 -translate-x-1/2 top-full mt-2
      whitespace-nowrap
      rounded-md
      bg-gray-900 text-white
      text-xs font-medium
      px-2 py-1

      opacity-0 scale-95
      pointer-events-none

      group-hover:opacity-100
      group-hover:scale-100

      transition-all duration-200
      z-50
    "
                >
                  Click to get options

                  {/* Arrow (Top pointing) */}
                  <div
                    className="
        absolute left-1/2 -translate-x-1/2 -top-1
        w-2 h-2
        bg-gray-900
        rotate-45
      "
                  />
                </div>
              </div>


              {showProfileOptions && (
                <div
                  className="
        absolute right-0 mt-3 w-56
        bg-white text-gray-800
        rounded-2xl shadow-xl
        border border-gray-200
        z-50 overflow-hidden
      "
                >

                  <div className="px-4 py-3 bg-gray-50 border-b">
                    <p className="text-sm font-semibold text-gray-900">
                      {ProfileName || "Admin User"}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {loggedInEmail}
                    </p>
                  </div>


<div className="py-1">
  <button
    type="button"
    onClick={() => {
      setOpenProfile(true);
      setShowProfileOptions(false);
      setshowReferalPopup(false);
    }}
    className="w-full px-4 py-2.5 flex items-center gap-3 text-sm hover:bg-slate-100"
  >
    <User size={16} className="text-slate-500" />
    My Profile
  </button>

  <button
    type="button"
    onClick={() => {
      setAttendeceView(true);
      setShowProfileOptions(false)
      setshowReferalPopup(false);
    }}
    className="w-full px-4 py-2.5 flex items-center gap-3 text-sm hover:bg-slate-100"
  >
    <ClipboardCheck size={16} className="text-slate-500" />
    My Attendance
  </button>
  <button
    type="button"
    onClick={() => {
      setShowDutyRoster(true);
      setShowProfileOptions(false)
      setshowReferalPopup(false);
    }}
    className="w-full px-4 py-2.5 flex items-center gap-3 text-sm hover:bg-slate-100"
  >
    <CalendarDays size={16} className="text-slate-500" />
    My Roater
  </button>


  {/* Skills */}
  <button
    type="button"
    onClick={() => {
      setSkillsView(true);
      setShowProfileOptions(false);
      setshowReferalPopup(false);
    }}
    className="w-full px-4 py-2.5 flex items-center gap-3 text-sm hover:bg-slate-100"
  >
    <GraduationCap size={16} className="text-slate-500" />
    Skills
  </button>

  {/* Salary Slip */}
  <button
    type="button"
    onClick={() => {
      setSalarySlipView(true);
      setShowProfileOptions(false);
      setshowReferalPopup(false);
    }}
    className="w-full px-4 py-2.5 flex items-center gap-3 text-sm hover:bg-slate-100"
  >
    <FileText size={16} className="text-slate-500" />
    Salary Slip
  </button>

  <button
    type="button"
    onClick={() => {
      setOpenExpense(true);
      setShowProfileOptions(false);
      setshowReferalPopup(false);
    }}
    className="w-full px-4 py-2.5 flex items-center gap-3 text-sm hover:bg-slate-100"
  >
    <IndianRupee size={16} className="text-slate-500" />
    Post Expense
  </button>

  <button
    type="button"
    className="w-full px-4 py-2 flex items-center gap-3 text-sm hover:bg-slate-100"
    onClick={() => {
      setshowReferalPopup(true);
      setOpenExpense(false);
      setShowProfileOptions(false);
    }}
  >
    <Share2 size={16} className="text-slate-500" />
    Referral
  </button>

  <button
    type="button"
    className="w-full px-4 py-2 flex items-center gap-3 text-sm hover:bg-slate-100"
  >
    <Shield size={16} className="text-slate-500" />
    Security
  </button>

  <button
    type="button"
    className="w-full px-4 py-2 flex items-center gap-3 text-sm hover:bg-slate-100"
  >
    <Settings size={16} className="text-slate-500" />
    Settings
  </button>

  <button
    type="button"
    className="w-full px-4 py-2 flex items-center gap-3 text-sm hover:bg-slate-100"
  >
    <HelpCircle size={16} className="text-slate-500" />
    Help & Support
  </button>
</div>


                  <div className="h-px bg-gray-200" />


<button
  type="button"
  disabled={isLoggingOut}
  onClick={async () => {
    const confirmed = window.confirm(
      "Are you sure you want to log out?"
    );

    if (!confirmed) return;

    setIsLoggingOut(true);

    try {
      // 1. Destroy server-side session and expire cookie
      await axios.post("/api/auth/logout");

    } catch (error) {
      console.error("Logout API Error:", error);
    } finally {
      // 2. Clear client-side authentication data
      localStorage.removeItem("UserId");
      sessionStorage.clear();

      // 3. Clear browser Cache Storage
      if ("caches" in window) {
        try {
          const cacheKeys = await caches.keys();

          await Promise.all(
            cacheKeys.map((key) => caches.delete(key))
          );
        } catch (error) {
          console.error("Cache cleanup error:", error);
        }
      }

      // 4. Close dropdown
      setShowProfileOptions(false);

      // 5. Redirect to login
      window.location.replace("/sign-in");
    }
  }}
  className="
    w-full px-4 py-2.5
    flex items-center gap-3
    text-sm font-medium
    text-red-600
    hover:bg-red-50
    disabled:opacity-50
  "
>
  <LogOut size={16} aria-hidden="true" />
  {isLoggingOut ? "Logging out..." : "Logout"}
</button>

                </div>
              )}
            </div>




            {/* Logout Button (optional – can be removed if dropdown logout is used) */}
            {/* <button
      onClick={handleLogout}
      className="hidden sm:flex items-center gap-2 px-3 sm:px-4 py-2 bg-gradient-to-br from-[#00A9A5] to-[#005f61] hover:from-[#01cfc7] hover:to-[#00403e] text-white rounded-xl font-semibold shadow-lg transition-all duration-150 text-sm"
    >
      <LogOut size={18} />
      Logout
    </button> */}
          </div>
        </header>

        
        <SessionExpiredPopup
          isOpen={LoginEmailPop}
          logoSrc="/Icons/Curate-logoq.png"
          onClose={() => setLoginEmailPop(false)}
          onRefresh={() =>  window.location.href = "/"}
      onLoginAgain={async () => {
  try {
    await axios.post("/api/auth/logout");
  } catch (error) {
    console.error("Logout error:", error);
  } finally {
    localStorage.removeItem("UserId");
    sessionStorage.clear();
    setShowProfileOptions(false);
    window.location.replace("/sign-in");
  }
}}  
        />

        {AttendeceView && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
            onClick={() => setAttendeceView(false)}
          >

            <div
              className="relative w-full max-w-xl mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <MarkAttendance
         userId={authenticatedUser?.userId}
                userName={ProfileName}
             
             
                onSubmit={async (data) => {
               
                  await axios.post("/api/attendance", data);
                }}
                onClose={() => setAttendeceView(false)}
              />
            </div>

          </div>
        )}

        {openExpense && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
            <PostExpense
              employeeId={
  authenticatedUser?.employeeId ||
  authenticatedUser?.userId ||
  ""
}
              employeeName={ProfileName}
              expenseTypes={[
                "Travel",
                "Food",
                "Accommodation",
                "Medical",
                "Other",
              ]}
              onSubmit={(data) =>SubmitExpense(data)}
              onClose={() => setOpenExpense(false)}
            />
          </div>
        )}

        {showReferalPopup && <ReferralPopup onClose={() => setshowReferalPopup(false)} />}
        <PermissionDeniedPopup
          open={showPermissionPopup}
          onClose={() => setShowPermissionPopup(false)}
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
        {/* <main className="flex-1 overflow-y-auto p-4 sm:p-3 lg:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6"> */}
        <main className="min-w-0 flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6">
          <div className="lg:col-span-8 space-y-6">

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
              {tabs.map((tab: any, index) => (
                <div
                  className="cursor-pointer rounded-xl focus-within:ring-2 focus-within:ring-teal-600"
                  key={tab.name}
                  onClick={
                    () => { if (tab.name !== "Call Enquiry") { Switching(tab.name) } }
                  }
                >

                  <div
                    key={tab.name}
                    className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-gray-100 bg-white p-3 text-center shadow-md transition-transform hover:scale-[1.03] hover:border-teal-300 hover:shadow-lg sm:p-4"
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
                      {/* <div className="relative group inline-block">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium cursor-pointer ${tab.growth.startsWith("+")
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                          }`}
                      >
                        {tab.growth}
                      </span>
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-max max-w-xs rounded-md bg-gray-800 text-white text-[10px] px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none whitespace-nowrap">
                        {tab.growth.startsWith("+")
                          ? "Growth compared to the previous month 📈"
                          : "Fall compared to the previous month 📉"}
                      </div>
                    </div> */}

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

                          <button
                            type="button"
                            onClick={() => setShowCallEnquiry(true)}
                            className="rounded-md cursor-pointer text-xs px-2 py-1
      bg-gradient-to-r from-green-400 to-green-500
      text-white font-medium
      hover:from-emerald-400 transition"
                          >
                      📞 Call Enquiry

                          </button>
                        </div>
                      )}

                    </div>
                  </div>
                </div>

              ))}
            </div>
          </div>
 
        <SubheadingPop
        show={ShowSideHeadingsPopuo}
        onClose={() => setShowSideHeadingsPopuo(false)}
        MainHeading={"Accounts"}
  Description={"Manage accounts with elegance and precision"}
        logo="/Icons/Curate-logoq.png"
        items={sectionItems}
      />
          {showAccessDenied && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
              <div className="relative w-full max-w-md rounded-xl bg-white shadow-2xl">

                <div className="flex items-center justify-center gap-3 rounded-t-xl bg-red-600 px-6 py-4 text-white">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                    <UserX className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-semibold tracking-wide">
                    Access Restricted
                  </h2>
                </div>


                <div className="px-6 py-6 text-center">
                  <p className="text-sm leading-relaxed text-gray-700">
                    This section is reserved for{" "}
                    <span className="font-semibold text-red-600">Management</span>.
                    <br />
                    You do not have permission to access Employees.
                  </p>
                </div>


                <div className="flex justify-end border-t border-gray-200 px-6 py-4">
                  <button
                    type="button"
                    onClick={() => setShowAccessDenied(false)}
                    className="rounded-lg bg-red-600 px-5 py-2 text-sm cursor-pointer font-semibold text-white
                   shadow transition hover:bg-red-700 active:scale-95"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>

          )}

          {showCallEnquiry && (
            <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-2 sm:p-4">
              <div className="flex max-h-[95dvh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">

                <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-white px-3 py-3 sm:px-6 sm:py-4">
                  <div className="flex min-w-0 items-center gap-2">
                    <img src="Icons/Curate-logoq.png" className="h-8 shrink-0 sm:h-9" alt="CompanyLogo" />
                    <div>
                      <h3 className="text-base font-semibold text-gray-800 sm:text-lg">Call Enquiry</h3>
                      <p className="text-xs text-gray-500">Log a quick enquiry from a phone call</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCallEnquiry(false)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-red-500"
                  >
                    ✕
                  </button>
                </div>

              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-4 sm:px-4 md:px-6 sm:py-5">
<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                    <div className="w-full">
                      <label className="block text-xs font-medium text-teal-600
                       mb-1">Client Name <span className="text-red-500">*</span></label>
                    <div className="flex gap-2 w-full">
                        <select
                          name="title"
                          onChange={handleChange}
                          required
                          className="w-[110px] shrink-0 rounded-lg border border-gray-300 px-3 py-3 text-sm text-gray-800"
                        >
                          <option value="">Title</option>
                          <option value="Mr">Mr</option>
                          <option value="Mrs">Mrs</option>
                          <option value="Miss">Miss</option>

                        </select>

                        <input
                          type="text"
                          name="ClientName"
                          onKeyDown={(e) => {
                            if (/[0-9]/.test(e.key)) {
                              e.preventDefault();
                            }
                          }}
                          onChange={handleChange}
                          value={EnquiryForm.ClientName}
                          placeholder="Full name"
                          required
className="flex-1 min-w-0 rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder:text-gray-500 focus:ring-2 focus:ring-gray-800 focus:border-transparent"
                        />
                      </div>
                    </div>
                    <div className="w-full">
                      <label className="block text-xs font-medium text-teal-600 mb-1">Patient Name </label>
                      <div className="flex gap-2 w-full">
                        <select
                          name="Patienttitle"
                          onChange={handleChange}
                          required
                          className="w-[110px] shrink-0 rounded-lg border border-gray-300 px-3 py-3 text-sm text-gray-800"
                        >
                          <option value="">Title</option>
                          <option value="Mr">Mr</option>
                          <option value="Mrs">Mrs</option>
                          <option value="Miss">Miss</option>

                        </select>
                        <input
                          type="text"
                          name="patientName"

                          value={EnquiryForm.patientName}
                          onKeyDown={(e) => {
                            if (/[0-9]/.test(e.key)) {
                              e.preventDefault();
                            }
                          }}
                          onChange={handleChange}
                          placeholder="Patient Full name"

className="flex-1 min-w-0 rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder:text-gray-500 focus:ring-2 focus:ring-gray-800 focus:border-transparent"
                        />
                      </div>
                    </div>

                    <div className="w-full">
                      <label className="block text-xs font-medium text-teal-600 mb-1">Mobile Number <span className="text-red-500">*</span></label>

                      <input
                        type="tel"
                        name="ClientContact"
                        autoComplete="off"
                        required
                        value={EnquiryForm.ClientContact || ""}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, "");
                          if (value.length <= 10) {
                            handleChange({
                              target: { name: "ClientContact", value },
                            });
                          }
                        }}
                        placeholder="10-digit Indian mobile number"
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm tracking-widest focus:ring-2 focus:ring-gray-800 focus:border-transparent"
                      />
                      {EnquiryForm.ClientContact &&
                        !/^[6-9]\d{9}$/.test(EnquiryForm.ClientContact) && (
                          <p className="mt-1 text-xs text-red-500">Enter a valid Indian mobile number</p>
                        )}
                      <div className="flex items-center gap-2 mt-2">
                        <button className="text-[10px] font-medium rounded-md cursor-pointer bg-blue-500 hover:bg-blue-600 text-white px-1 py-1 transition" onClick={UpdateIrralaventInfo}>
                          Irrelevant
                        </button>

                        <div className="relative group">
                          <Info className="w-3 h-3 text-gray-500 cursor-pointer" />


                          <div className="absolute left-6 top-1/2 -translate-y-1/2 hidden group-hover:block bg-gray-800 text-white text-xs rounded-md px-2 py-1 whitespace-nowrap shadow-md">
                            Call Irrelevant to Our Service and Just Collecting Information
                          </div>
                        </div>
                      </div>
                      {EnquiryMessage &&
                        <p className={EnquiryMessage?.includes("Successfully") ? 'text-green-800 text-center mb-4' : 'text-red-500 text-center mb-4'}>{EnquiryMessage}</p>}
                    </div>

                    <div className="w-full">
                      <label className="block text-xs font-medium text-teal-600 mb-1">Email Address</label>

                      <input
                        type="email"
                        name="ClientEmail"
                        onChange={handleChange}
                        value={EnquiryForm.ClientEmail}
                        placeholder="example@email.com"
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>


                     <div className="w-full">
                      <label className="block text-xs font-medium text-teal-600 mb-2">
                        Patient Gender <span className="text-red-500">*</span>

                      </label>
                      <div className="flex gap-6">
                        {["Male", "Female"].map((gender) => (
                          <label key={gender} className="flex items-center gap-2">
                            <input type="radio" name="patientGender" value={gender} className="h-5 w-5 accent-indigo-500" onChange={handleChange} />
                            <span className="text-sm text-gray-700">{gender}</span>
                          </label>
                        ))}
                      </div>
                    </div>
<div className="w-full">
                      <label className="block text-xs font-medium text-teal-600 mb-2">
                        Client Gender <span className="text-red-500">*</span>

                      </label>
                      <div className="flex gap-6">
                        {["Male", "Female"].map((gender) => (
                          <label key={gender} className="flex items-center gap-2">
                            <input type="radio" name="clientGender" value={gender} className="h-5 w-5 accent-indigo-500" onChange={handleChange} />
                            <span className="text-sm text-gray-700">{gender}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="w-full">
                      <label className="block text-xs font-medium text-teal-600 mb-1">
                        Patient Age <span className="text-red-500">*</span>

                      </label>
                      <input
                        type="number"
                        name="patientAge"
                        onChange={handleChange}
                        value={EnquiryForm.patientAge}
                        min={0}
                        max={120}
                        placeholder="Enter age"
                        required
                        className="w-full rounded-md border border-gray-300 px-3 py-3 text-sm focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="w-full">
                      <label className="block text-xs font-medium text-teal-600 mb-1">
                        Patient Weight <span className="text-red-500">*</span>

                      </label>

                      <input
                        type="number"
                        name="patientWeight"
                        value={EnquiryForm.patientWeight}
                        onChange={handleChange}
                        min={0}
                        max={120}
                        placeholder="Enter Weight KG's"
                        className="w-full rounded-md border border-gray-300 px-3 py-3 text-sm focus:ring-2 focus:ring-blue-500"
                      />
                          <div className="flex items-center justify-start mt-2 gap-6">
                <p className="text-sm  text-gray-600 font-bold">Weight Report:</p>
        {Weightoptions.map((opt) => (
          <label key={opt} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              checked={EnquiryForm.WeightReport === opt}
              onChange={()=>{
                setEnquiryForm((prev:any)=>({
                  ...prev,
                  WeightReport:opt
                }))
              }}
              className="h-4 w-4 accent-indigo-500"
            />
            <span className="text-sm text-gray-700">{opt}</span>
          </label>
        ))}
      </div>
                    </div>
                    <div className="w-full">
                      <label className="block text-xs font-medium text-teal-600 mb-1">
                        Patient Height <span className="text-red-500">*</span>

                      </label>

                      <input
                        type="number"
                        name="patientHeight"
                        value={EnquiryForm.patientHeight}
                        onChange={handleChange}
                        min={0}
                        max={120}
                        placeholder="Enter Height CM's"
                        className="w-full rounded-md border border-gray-300 px-3 py-3 text-sm focus:ring-2 focus:ring-blue-500"
                      />
                          <div className="flex items-center justify-start mt-2 gap-6">
                <p className="text-sm  text-gray-700 font-bold">Height Report:</p>
        {Weightoptions.map((opt) => (
          <label key={opt} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              checked={EnquiryForm.HeightReport === opt}
              onChange={()=>{
                setEnquiryForm((prev:any)=>({
                  ...prev,
                  HeightReport:opt
                }))
              }}
              className="h-4 w-4 accent-indigo-500"
            />
            <span className="text-sm text-gray-700">{opt}</span>
          </label>
        ))}
      </div>
                    </div>

                   


                    






                    <div className="w-full min-w-0 space-y-4">
  <div className="relative">
                      <label className="block text-xs font-medium text-teal-600 mb-2">Service Type</label>

                      <input
                        type="text"
                        value={EnquiryForm.ServiceType}
                        placeholder="Enter service type"
                        onChange={(e) => {
                          setEnquiryForm((prev: any) => ({
                            ...prev,
                            ServiceType: e.target.value,
                          }));
                          setShowServiceSuggestions(true);
                        }}
                        onFocus={() => setShowServiceSuggestions(true)}
                        onBlur={() =>
                          setTimeout(() => setShowServiceSuggestions(false), 150)
                        }
                        className="w-full rounded-md border px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                      />

                      {showServiceSuggestions && EnquiryForm.ServiceType && (
                        <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-md border bg-white shadow">
                          {healthcareServicesforCallEnquiry
                            .filter((service) =>
                              service
                                .toLowerCase()
                                .includes(EnquiryForm.ServiceType.toLowerCase())
                            )
                            .map((service, index) => (
                              <li
                                key={index}
                                onClick={() => {
                                  setEnquiryForm((prev: any) => ({
                                    ...prev,
                                    ServiceType: service,
                                  }));
                                  setShowServiceSuggestions(false);
                                }}
                                className="cursor-pointer px-3 py-2 text-sm hover:bg-blue-50"
                              >
                                {service}
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>
                      <div>
                        <label className="block text-xs font-medium text-teal-600 mb-2">
                          Working Hours <span className="text-red-500">*</span>
                        </label>

                        <select
                          name="WorkingHours"
                          onChange={handleChange}
                          value={EnquiryForm.WorkingHours}
                          className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">Select hours</option>
                          {Array.from({ length: 24 }, (_, i) => i + 1).map((hour) => (
                            <option key={hour} value={hour}>
                              {hour} {hour === 1 ? "hour" : "hours"}
                            </option>
                          ))}
                        </select>
                      </div>


                      <div className="flex gap-6">
                        {options.map((opt) => (
                          <label key={opt} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              checked={EnquiryForm.WorkType === opt}
                              onChange={() => {
                                setEnquiryForm((prev: any) => ({
                                  ...prev,
                                  WorkType: opt,
                                  ...(opt === "Stay In" && { WorkingHours: 24 }),
                                  ...(opt === "Long Day" && { WorkingHours: 12 }),
                                  ...(opt === "Long Night" && { WorkingHours: 12 }),
                                }));
                              }}
                              className="h-4 w-4 accent-indigo-500"
                            />
                            <span className="text-sm text-gray-700">{opt}</span>
                          </label>
                        ))}
                      </div>

                      {/* Button */}
                      {!showExtra && (
                        <button
                          type="button"
                          onClick={() => setShowExtra(true)}
                          className="text-sm bg-indigo-500 text-white px-3 py-1 rounded-md hover:bg-indigo-600"
                        >
                          Required Additional {EnquiryForm.ServiceType ? EnquiryForm.ServiceType : "HCP"}?
                        </button>
                      )}

                      {/* Extra Section */}
                      {showExtra && (
                        <div className="relative border-t pt-4 space-y-3">
                          {/* Close Icon */}
                          <button
                            type="button"
                            onClick={() => {
                              setShowExtra(false);
                              setEnquiryForm({ ...EnquiryForm, ExtraWorkingHours: "", ExtraWorkType: "" });
                            }}
                            className="absolute top-0 right-0 text-gray-400 hover:text-gray-600 text-lg"
                          >
                            ✕
                          </button>

                          {/* Dropdown */}
                          <select
                            name="ExtraWorkingHours"
                            onChange={handleChange}
                            value={EnquiryForm.ExtraWorkingHours}
                            className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="">Select hours</option>
                            {Array.from({ length: 24 }, (_, i) => i + 1).map((hour) => (
                              <option key={hour} value={hour}>
                                {hour} {hour === 1 ? "hour" : "hours"}
                              </option>
                            ))}
                          </select>


                          <div className="flex gap-6">
                            {options.map((opt) => (
                              <label key={opt} className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  checked={EnquiryForm.ExtraWorkType === opt}

                                  onChange={() => {
                                    setEnquiryForm((prev: any) => ({
                                      ...prev,
                                      ExtraWorkType: opt,
                                      ...(opt === "Stay In" && { ExtraWorkingHours: 24 }),
                                      ...(opt === "Long Day" && { ExtraWorkingHours: 12 }),
                                      ...(opt === "Long Night" && { ExtraWorkingHours: 12 }),
                                    }));
                                  }}
                                  className="h-4 w-4 accent-indigo-500"
                                />
                                <span className="text-sm text-gray-700">{opt}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="relative">
                      <label className="block text-xs font-medium text-teal-600 mb-2">
                        Lead Source <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="text"
                        value={EnquiryForm.NewLead}
                        required
                        placeholder="Type Lead Source"
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500"
                        onChange={(e) => {
                          const value = e.target.value;

                          setEnquiryForm({ ...EnquiryForm, NewLead: value });

                          if (!value.trim()) {
                            setShowLeadSuggestions(false);
                            return;
                          }

                          const results = LeadSources.filter((item) =>
                            item.toLowerCase().includes(value.toLowerCase())
                          );

                          setFilteredLeads(results);
                          setShowLeadSuggestions(results.length > 0);
                        }}
                      />

                      {showLeadSuggestions && (
                        <div className="absolute z-20 mt-2 w-full rounded-xl border border-gray-200 bg-white shadow-lg max-h-48 overflow-y-auto">
                          {filteredLeads.map((lead, index) => (
                            <p
                              key={index}
                              className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100"
                              onClick={() => {
                                setEnquiryForm({ ...EnquiryForm, NewLead: lead });
                                setShowLeadSuggestions(false);
                              }}
                            >
                              {lead}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div className="w-full mt-100px">
                      <label className="block text-xs font-medium text-teal-600 mb-2">{EnquiryForm.ServiceType ? EnquiryForm.ServiceType : "HCP"} Preferred</label>

                      <div className="flex gap-6">
                        {["Male", "Female"].map((opt) => (
                          <label key={opt} className="flex items-center gap-2">
                            <input type="radio" name="HCPPreferGender" value={opt} className="h-5 w-5 accent-indigo-500" onChange={handleChange} />
                            <span className="text-sm text-gray-700">{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="relative">
                      <label className="block text-xs font-medium text-teal-600 mb-2">
                        Curate Lead Source <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="text"
                        value={EnquiryForm.CurateNewLead}
                        required
                        placeholder="Type Curate Lead Source"
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500"
                        onChange={(e) => {
                          const value = e.target.value;

                          setEnquiryForm({ ...EnquiryForm, CurateNewLead: value });

                          if (!value.trim()) {
                            setShowLeadSuggestions(false);
                            return;
                          }

                          const results = LeadSources.filter((item) =>
                            item.toLowerCase().includes(value.toLowerCase())
                          );

                          setFilteredLeads(results);
                          setCurateShowLeadSuggestions(results.length > 0);
                        }}
                      />

                      {showCurateLeadSuggestions && (
                        <div className="absolute z-20 mt-2 w-full rounded-xl border border-gray-200 bg-white shadow-lg max-h-48 overflow-y-auto">
                          {filteredLeads.map((lead, index) => (
                            <p
                              key={index}
                              className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100"
                              onClick={() => {
                                setEnquiryForm({ ...EnquiryForm, CurateNewLead: lead });
                                setCurateShowLeadSuggestions(false);
                              }}
                            >
                              {lead}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="w-full relative">
                      <label className="block text-xs font-medium text-teal-600 mb-1">Language Preferred</label>

                      <input
                        type="text"
                        value={languageInput || EnquiryForm.PreferredLanguage}
                        onChange={handleLanguageChange}
                        placeholder="Type preferred language"
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500"
                      />
                      {languageOptions.length > 0 && (
                        <div className="absolute z-10 mt-1 w-full max-h-40 overflow-y-auto rounded-xl border bg-white shadow">
                          {languageOptions.map((lang) => (
                            <div
                              key={lang}
                              onClick={() => selectLanguage(lang)}
                              className="cursor-pointer px-4 py-2 text-sm hover:bg-gray-100"
                            >
                              {lang}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
  {/* House Number */}
  <div>
    <label className="block text-xs font-medium text-teal-600 mb-1">
      House Number
    </label>
    <input
      type="text"
      name="houseNumber"
      value={EnquiryForm.houseNumber}
      onChange={(e:any)=>{
         setEnquiryForm((prev: any) => ({
      ...prev,
      houseNumber: e.target.value,
    }));
      }}
      placeholder="Enter house number"
      className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500"
    />
  </div>

  {/* Address Line 1 */}
  <div>
    <label className="block text-xs font-medium text-teal-600 mb-1">
      Address Line 1
    </label>
    <input
      type="text"
      name="addressLine1"
       value={EnquiryForm.addressLine1}
      onChange={(e:any)=>{
         setEnquiryForm((prev: any) => ({
      ...prev,
      addressLine1: e.target.value,
    }));
      }}
      placeholder="Street / Colony"
      className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500"
    />
  </div>

  {/* Address Line 2 */}
  <div className="md:col-span-2">
    <label className="block text-xs font-medium text-teal-600 mb-1">
      Address Line 2
    </label>
    <input
      type="text"
      name="addressLine2"
      value={EnquiryForm.addressLine2}
      onChange={(e:any)=>{
         setEnquiryForm((prev: any) => ({
      ...prev,
      addressLine2: e.target.value,
    }));
      }}
      placeholder="Landmark / Apartment / Optional"
      className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500"
    />
  </div>

  {/* Service Area */}
  <div className="w-full relative md:col-span-2">
    <label className="block text-xs font-medium text-teal-600 mb-1">
      Service Area
    </label>

    <input
      type="text"
      value={value}
      onChange={handleAreaChange}
      placeholder="Enter area in Hyderabad"
      className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500"
    />

    {suggestions.length > 0 && (
      <div className="absolute z-10 mt-1 w-full max-h-44 overflow-y-auto rounded-md border bg-white shadow-sm">
        {suggestions.map((area) => (
          <div
            key={area}
            onClick={() => selectArea(area)}
            className="cursor-pointer px-3 py-2 text-sm hover:bg-gray-100"
          >
            {area}
          </div>
        ))}
      </div>
    )}
  </div>


<div className="w-full relative md:col-span-2">
  <label className="block text-xs font-medium text-teal-600 mb-1">
    Service State <span className="text-red-500">*</span> 
  </label>

  <select
    name="serviceState"
    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-teal-500"
    defaultValue=""
    onChange={(e) => {
      setEnquiryForm({
        ...EnquiryForm,
        serviceState: e.target.value,
      });
    }}
  >
    <option value="" disabled>
      Select Service State
    </option>

    {IndianStates.map((state) => (
      <option key={state} value={state}>
        {state}
      </option>
    ))}
  </select>
</div>
</div>
 <div id="Charges" className="bg-white rounded-lg shadow p-4 space-y-2">
                    <h2 className="text-sm font-semibold text-teal-600 whitespace-nowrap">
                      Day Charges:
                    </h2>
                    {/* <div className="flex items-center gap-4">
  <h2 className="text-sm font-semibold text-teal-600 whitespace-nowrap">
    Charges:
  </h2>

  <label className="flex items-center gap-1 cursor-pointer">
    <input type="checkbox" className="accent-teal-600" checked={DailyChargeType} onChange={()=>{setMonthlyChargeType(!MonthlyChargeType),setDailyChargeType(!DailyChargeType)}}/>
    <span className="text-sm text-gray-700">Daily</span>
  </label>

  <label className="flex items-center gap-1 cursor-pointer">
    <input type="checkbox" className="accent-teal-600" checked={MonthlyChargeType} onChange={()=>{setMonthlyChargeType(!MonthlyChargeType),setDailyChargeType(!DailyChargeType)}}/>
    <span className="text-sm text-gray-700">Monthly</span>
  </label>
</div> */}
                    {DailyChargeType ?
                      <div>
                    
                              <div className="w-full space-y-2">
 

  {/* Input */}
  <input
    type="text"
    placeholder="Enter Day Charges"
    value={EnquiryForm.serviceCharges}
    onChange={(e) => {
      const value = e.target.value;

      setEnquiryForm({
        ...EnquiryForm,
        serviceCharges: value,
      });

      const numericValue = Number(value.replace(/[^0-9]/g, ""));

      if (!numericValue) {
        setEnquiryMessage("");
        return;
      }

      if (numericValue < 800) {
        setEnquiryMessage("Price Not Offerable");
      } else {
        setEnquiryMessage("");
      }
    }}
    className={`w-full rounded-xl border bg-gray-50 px-4 py-3 text-sm 
    shadow-sm transition-all duration-200 placeholder:text-gray-400
    focus:outline-none focus:ring-4
    ${
      EnquiryMessage
        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
        : "border-gray-300 focus:border-teal-500 focus:ring-teal-100"
    }`}
  />

  {/* Helper Text */}
  {!EnquiryMessage && (
    <p className="text-xs text-gray-500">
      Minimum offerable price is 800
    </p>
  )}
</div>
                      
                      </div> : <input
                        type="text"
                        placeholder="Enter Monthly Amount"
                        onChange={(e: any) => setEnquiryForm({ ...EnquiryForm, MonthlyServiceCharge: e.target.value })}
                        className="px-3 py-1.5 text-sm border border-gray-300 rounded-md 
             focus:outline-none focus:ring-2 focus:ring-teal-500 
             focus:border-teal-500 placeholder-gray-400"
                      />}

                  <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-md space-y-4">
  {/* Header */}
  <div className="flex items-center justify-between">
    <div>
      <h3 className="text-sm font-semibold text-teal-600 whitespace-nowrap">
        Registration Fee 
      </h3>
      <p className="text-xs text-gray-500">
        Apply a discount if available
      </p>
    </div>

    <span className="rounded-full bg-teal-100 px-3 py-1 text-sm font-semibold text-teal-700">
      1500
    </span>
  </div>

  {/* Discount Section */}
  {DiscountStatus ? (
    <button
      onClick={() => SetDiscountStatus(false)}
      className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 
      px-4 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-300 
      hover:scale-[1.02] hover:shadow-xl active:scale-95"
    >
      + Add Discount
    </button>
  ) : (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">
        Registration Discount
      </label>

      <input
        type="number"
        placeholder="Enter discount amount"
        onChange={(e) => SetClientDiscount(e.target.value)}
        className="w-full rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 
        text-gray-700 shadow-sm transition-all duration-200 
        placeholder:text-gray-400
        focus:border-teal-500 focus:bg-white focus:outline-none 
        focus:ring-4 focus:ring-teal-100"
      />
    </div>
  )}
  <div>
<div className="rounded-lg border border-gray-200 bg-white shadow-sm">
  <div className="border-b border-gray-100 px-3 py-2">
    <h3 className="text-xs font-bold uppercase tracking-wide text-[#1392d3]">
      Team Selection
    </h3>
  </div>

  <div className="space-y-1 p-2">
    {[1, 2, 3].map((each) => {
      const isActive =EnquiryForm.Team===each

      return (
        <button
          key={each}
          onClick={() => setEnquiryForm((prev: any) => ({
                              ...prev,
                              Team: each,
                            }))}
          className={`
            group relative flex h-9 w-full items-center justify-between cursor-pointer
            rounded-lg border px-3 transition-all duration-200
            ${
              isActive
                ? "border-[#ff1493] bg-pink-50 shadow-sm"
                : "border-gray-200 bg-white hover:border-[#ff1493] hover:bg-pink-50"
            }
          `}
        >
          {/* Left Indicator */}
          <div
            className={`absolute left-0 top-0 h-full w-1 rounded-l-lg ${
              isActive ? "bg-[#ff1493]" : "bg-[#50c896]"
            }`}
          />

          <div className="flex items-center gap-2 pl-2">
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-md text-[11px] ${
                isActive
                  ? "bg-[#ff1493] text-white"
                  : "bg-[#ff1493]/10 text-[#ff1493]"
              }`}
            >
              👥
            </div>

            <span
              className={`text-xs font-semibold ${
                isActive ? "text-[#ff1493]" : "text-gray-700"
              }`}
            >
              Team {each}
            </span>
          </div>

          {isActive ? (
            <span className="text-sm text-[#50c896]">✓</span>
          ) : (
            <span className="text-sm text-gray-400 transition-transform group-hover:translate-x-1">
              →
            </span>
          )}
        </button>
      );
    })}
  </div>
</div>
                
  </div>
</div>


                   
                  


                  </div>

                  
                    <div className="w-full max-w-md">
                      <label className="block text-xs font-medium text-teal-600 mb-2">Health Condition</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={EnquiryForm.patientHealthCard}
                          placeholder="Enter health condition"
                          onChange={(e) => {
                            setEnquiryForm((prev: any) => ({
                              ...prev,
                              patientHealthCard: e.target.value,
                            }));
                            setShowHealthCardSuggestions(true);
                          }}
                          onFocus={() => setShowHealthCardSuggestions(true)}
                          onBlur={() =>
                            setTimeout(() => setShowHealthCardSuggestions(false), 150)
                          }
                          className="w-full rounded-md border px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                        />

                        {showHealthCardSuggestions && EnquiryForm.patientHealthCard && (
                          <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-md border bg-white shadow">
                            {Health_Card.filter((item) =>
                              item
                                .toLowerCase()
                                .includes(EnquiryForm.patientHealthCard.toLowerCase())
                            ).map((item, index) => (
                              <li
                                key={index}
                                onClick={() => {
                                  setEnquiryForm((prev: any) => ({
                                    ...prev,
                                    patientHealthCard: item,
                                  }));
                                  setShowHealthCardSuggestions(false);
                                }}
                                className="cursor-pointer px-3 py-2 text-sm hover:bg-blue-50"
                              >
                                {item}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>

                 
                  <div>

                    <div>
                      <label className="block text-xs font-medium text-teal-600 mb-1">Reason for service</label>

                      <textarea
                        name="Reasonforservice"
                        onChange={handleChange}
                        placeholder="Short call summary"
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm resize-none h-24 focus:ring-2 focus:ring-gray-800"
                      />
                    </div>
                    <label className="block text-xs font-medium text-teal-600 mb-1">Expected Service</label>

                    <textarea
                      name="ExpectedService"
                      onChange={handleChange}
                      placeholder="Short call summary"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm resize-none h-24 focus:ring-2 focus:ring-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-teal-600 mb-1">Note</label>

                    <textarea
                      name="ClientNote"
                      onChange={handleChange}
                      placeholder="Short call summary"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm resize-none h-24 focus:ring-2 focus:ring-gray-800"
                    />
                  </div>


                  <p className="text-lg  font-semibold text-gray-800 m-2 flex">Update Call Enquiry Status</p>
                  <div className="m-2 flex flex-wrap gap-2 sm:gap-4">

                    {["Save", "Send", "Lost", "Waiting List", "Irrelevant"].map((each: string, i: number) => (
                      <button
                        key={i}
                        type="button"
                        name="ClientStatus"
                        className={`min-h-9 flex-1 px-2 py-2 text-center text-xs sm:flex-none sm:text-sm ${each === EnquiryForm.ClientStatus && "border-2"
                          } rounded-md shadow cursor-pointer sm:px-3 ${filterColors[each] || "bg-gray-200 text-gray-800"
                          }`}

                        onClick={async () => {
                          setEnquiryMessage("")
                          setEnquiryForm({
                            ...EnquiryForm,
                            ClientStatus: each,
                          });
                          if (each === "Irrelevant ") {
                            if (EnquiryForm.ClientName === "" && EnquiryForm.patientName === "" && EnquiryForm.ClientContact === "") {
                              alert("Please Enter Client & Patient Name")
                              return
                            }
                            const result: any = await UpdateNotIntrestInformation(EnquiryForm);
                            setEnquiryMessage(result.message);
                            dispatch(Refresh(result.message))
                            setEnquiryForm({
                              ClientName: "",
                              patientName: "",
                              ClientContact: '',
                              ClientEmail: '',
                              patientAge: "",
                              patientGender: '',
                              HCPPreferGender: "",
                              NewLead: "",
                              CurateNewLead: '',
                              PreferredLanguage: "",
                              ClientArea: '',
                              ClientNote: "",
                              serviceCharges: "",
                              MonthlyServiceCharge: "",
                              ServiceType: "",
                              patientHealthCard: "",
                              ExpectedService: "",
                              Reasonforservice: "",
                              ClientStatus: "",
                              patientWeight: '',
                            })
                            setTimeout(() => { setEnquiryMessage(""); setShowCallEnquiry(false) }, 2000)
                            return;
                          }


                          if (each === "Send") {
                            if (EnquiryForm.ClientName === "" && EnquiryForm.patientName === "" && EnquiryForm.ClientContact === ""&& !EnquiryForm.ClientStatus) {
                              alert(`${!EnquiryForm.ClientStatus ? "Please Update Call Enquiry Status" : "Please Enter Client & Patient Name and Contact"}`)
                              return
                            }
                         UpdateCallEnquiry()
                           
                          }
                        }}


                      >
                        {each}
                      </button>
                    ))}
                  </div>
                 
                </div>

                <StaffNotificationModal
                  open={ShowNotification}
                  subMessage={NotificationStatus}
                  onClose={() => setShowNotification(false)}
                  onSend={(emails) => {
                    PostNotificationInfo(emails)
                  }}
                />
                <p className={EnquiryMessage?.includes("Successfully") ? 'text-green-800 text-center mb-4' : 'text-red-500 text-center mb-4'}>{EnquiryMessage}</p>

          <div className="sticky bottom-0 flex w-full flex-wrap items-center justify-end gap-3 border-t bg-gray-50 px-3 py-3 sm:px-6 sm:py-4">

                    <div className="flex w-full justify-end gap-2 sm:w-auto sm:gap-4">
                      <button
                        type="button"
                        onClick={() => setShowCallEnquiry(false)}
                        className="rounded-lg border px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 sm:px-4"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={UpdateCallEnquiry}
                        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 sm:px-5"
                      >
                        Save Enquiry
                      </button>
                    </div>
                  </div>
                  

              </div>
            </div>
          )}



          {/* <div className="lg:col-span-4 space-y-4">
  <div className="bg-white flex flex-col p-2 sm:p-4 rounded-xl shadow-md">
    <h2 className="text-base sm:text-lg font-semibold mb-3 text-gray-700">
      Active Bench List
    </h2>

    { BenchList.length === 0 ? (
  <p className="text-sm text-gray-500">Please Wait....</p>
) : (
      <ul className="space-y-3 sm:space-y-4">
        {BenchList.slice(0, 9).map((user: any, index: number) => (
          <li
            key={user.userId ?? `${user.ContactNumber}-${index}`}
            className="flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="Icons/DashBoardNurse.png"
                alt="User"
                className="w-8 h-8 sm:w-10 sm:h-10"
              />

              <div className="min-w-0">
                <p className="font-medium text-sm truncate">
                  {user.FirstName} {user.LastName}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {user.
Contact}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
              type="button"
                className="
                  px-4 py-2
                  rounded-md
                  border border-gray-300
                  bg-white
                  text-gray-700 text-sm font-medium
                  cursor-pointer
                  hover:bg-gray-50
                  transition
                  hover:shadow-lg
                  focus:outline-none
                  focus:ring-2
                  focus:ring-gray-400
                  focus:ring-offset-1
                "
              >
                Send Profile
              </button>

              <button
              type="button"
                className="px-2 sm:px-3 py-1 text-xs bg-green-100 text-green-600 rounded-lg cursor-pointer whitespace-nowrap"
                onClick={() =>
                  ShowDompleteInformation(user.userId, user.FirstName)
                }
              >
                <Eye />
              </button>
            </div>
          </li>
        ))}
      </ul>
    )}

    <div className="flex justify-end mt-2">
      <button
      type="button"
        className="px-2 py-2 w-[100px] text-center bg-teal-600 text-white text-sm font-medium rounded-lg shadow cursor-pointer transition-all duration-200"
        onClick={NavigatetoFullHCPlIST}
      >
        See more
      </button>
    </div>
  </div>
</div> */}



        </main>
      </div>}
    </div>:<UserTableList
  UpdateView={(view: DashboardView) =>{ setActiveView(view); setIsNavigating(false);}}
/>}
    </div>
  );
}