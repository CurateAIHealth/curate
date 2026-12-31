"use client";
let cachedRegisteredUsers: any[] = [];
let cachedTimeSheetInfo: any[] = [];

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, CircleCheckBig, Eye, Loader2, LogOut, SquarePen, Trash } from "lucide-react";
import { DeleteDeployMent, GetRegidterdUsers, GetTimeSheetInfo, GetTimeSheetInfoforPdr, GetUserInformation, InserTerminationData, TestInserTimeSheet, UpdateHCAnstatus, UpdateUserContactVerificationstatus } from "@/Lib/user.action";
import { useDispatch, useSelector } from "react-redux";
import { GetCurrentDeploymentData, Update_Main_Filter_Status, UpdateFetchedInformation, UpdateMonthFilter, UpdateSubHeading, UpdateYearFilter } from "@/Redux/action";
import TerminationTable from "@/Components/Terminations/page";
import { useRouter } from "next/navigation";
import { LoadingData } from "@/Components/Loading/page";
import { GetHCPFullName, normalizeDate, years } from "@/Lib/Actions";
import { teams } from "@/Lib/Content";
import LoadingPopup from "@/Components/SwitchMonth/page";
import axios from "axios";


type AttendanceStatus = "Present" | "Absent" | "Leave" | "Holiday";
const statusCycle: AttendanceStatus[] = ["Present", "Absent", "Leave", "Holiday"];

const parseEnInDate = (dateStr: string) => {
  if (!dateStr || typeof dateStr !== "string") return new Date(NaN);
  const [day, month, year] = dateStr.split("/").map(Number);
  return new Date(year, month - 1, day);
};
interface AttendanceData {
  date: string;
  day: string;
  updatedAt: string;
  status: "Present" | "Absent" | "Leave";
}


type AttendanceState = Record<number, AttendanceData>;
const ClientTable = () => {
  const [ClientsInformation, setClientsInformation] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState(false); 
  const [isChecking, setIsChecking] = useState(true);
 
  const users=useSelector((state:any)=>state.AdminUsers)
  const [Fineldate, setFineldate] = useState({
    date: '', day: "",
    updatedAt: "",
    status: ""
  })
  const [HCPName,setHCPName]=useState("")
 const [updatedAttendance, setUpdatedAttendance] = useState<AttendanceState>({});
 const [SaveButton,setSaveButton]=useState(false)
 

  const [TimeSheet_UserId, setTimeSheet_UserId] = useState("");
  const [selectedReason, setSelectedReason] = useState("");
  const [otherReason, setOtherReason] = useState("");
  const [showTimeSheet, setShowTimeSheet] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showDeletePopup, setShowDeletePopup] = useState(false);
  const [showExtendPopup,setshowExtendPopup]=useState(false)
  const [ExtendInfo,setExtendInfo]=useState<any>({})
  const [deleteTargetId, setDeleteTargetId] =  useState<any>();
  const [ActionStatusMessage,SetActionStatusMessage]= useState<any>();
  const [SearchResult,setSearchResult]=useState("")
  const [activeTeam, setActiveTeam] = useState(1);
  const SearchMonth=useSelector((state:any)=>state.FilterMonth) 
    const [isSwitchingMonth, setIsSwitchingMonth] = useState(false);
  const SearchYear=useSelector((state:any)=>state.FilterYear) 
const TimeStamp=useSelector((state:any)=>state.TimeStampInfo)
  const SubHeading = useSelector((state: any) => state.SubHeadinList);
  const UserFullInfo=useSelector((state:any)=>state.AdminFullInfo)
  const dispatch = useDispatch();
const Router=useRouter()
useEffect(() => {
    if (users?.length === 0) {
    Router.push("/");
  }
  let mounted = true;

  const fetchData = async () => {
    try {
      setIsChecking(true);

      const [ timesheetInfo] = await Promise.all([
      
        GetTimeSheetInfoforPdr(SearchMonth, SearchYear),
      ]);

      if (!mounted) return;

    
      setClientsInformation(timesheetInfo ?? []);
      dispatch(UpdateSubHeading("On Service"));
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      mounted && setIsChecking(false);
    }
  };

  fetchData();

  return () => {
    mounted = false;
  };
}, [dispatch]);

  const GetTeamNumber = (A: any) => {
    if (!users?.length || !A) return "Not Entered";

    const ImpTeamNumber=users.find((each:any)=>each.userType==="patient"&&each.userId===A)

    return Number(ImpTeamNumber?.Team) ?? "Not Entered";
  };

  const FinelTimeSheet = ClientsInformation.map((each: any) => {
    const normalizedAttendance =
      Array.isArray(each.Attendence) && each.Attendence.length > 0
        ? each.Attendence.map((att: any) => ({
            date: att.date,
            status: att.status || "Absent",
          }))
        : [];
    return {
      Client_Id: each.ClientId,
      HCA_Id: each.HCAId,
      Address:each.Address||"UnFilled",
      name: each.ClientName,
      email: each.ClientEmail,
      contact: each.ClientContact,
      HCAContact: each.HCAContact,
      HCA_Name: each.HCAName,
      location: each.Address||"UnFilled",
      TimeSheet: normalizedAttendance,
      StartDate:each.StartDate,
      PatientName: each.patientName,
      Patient_PhoneNumber: each.patientPhone,
      RreferralName: each.referralName,
      Type: each.Type,
      Status: each.Status,
      cPay: each.cPay,
      cTotal: each.cTotal,
      hcpPay: each.hcpPay,
      hcpSource: each.hcpSource,
      hcpTotal: each.hcpTotal,
      invoice: each.invoice,
      PDRStatus:each.PDRStatus,
      ServiceState:each.ServiceState,
      Team:GetTeamNumber(each.ClientId),
      Month:each.Month,




    };
  });

  const Finel = users.map((each: any) => ({
    id: each.userId,
    FirstName: each.FirstName,
    AadharNumber: each.AadharNumber,
    Age: each.Age,
    userType: each.userType,
    Location: each.Location||"UnFilled",
    Email: each.Email,
    Contact: each.ContactNumber,
    userId: each.userId,
    VerificationStatus: each.VerificationStatus,
    DetailedVerification: each.FinelVerification,
    EmailVerification: each.EmailVerification,
    ClientStatus: each.ClientStatus,
    Status: each.Status,
    provider:each.provider,
    payTerms:each.payTerms,
     Month:each.Month,


  }));
//  const handleDelete = () => {
//     if (selectedReason === "Other") {
//       confirmDelete(otherReason.trim());
//     } else {
//       confirmDelete(selectedReason);
//     }
//   };

  const isDeleteDisabled =
    !selectedReason || (selectedReason === "Other" && !otherReason.trim());
  const UpdateClient_UserId = (id: any,Name:any) => {
    setHCPName(Name)
    setTimeSheet_UserId(id);
    setShowTimeSheet(true);
  };
const UpdateInformation=()=>{
const message = `
Dear Healthcare Professional,

Please find below the attendance confirmation details of the Healthcare Professional:

👤 *Name:* ${HCPName}

✅ *Attendance Status:* ${Fineldate.status}
📅 *Date:* ${Fineldate.date}
   *Day:* ${Fineldate.day}
⏰ *Updated Time:* ${Fineldate.updatedAt}

Kind regards,  
*Curate Health Care Service*
`;


const phoneNumber='919347877159'

  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;


  window.open(whatsappUrl, "_blank");
  setShowTimeSheet(false);
}

const updatePopup = async (payload: any) => {
  try {
  
    SetActionStatusMessage("Please wait...");

    
    const [_, userInfo] = await Promise.all([
      dispatch(GetCurrentDeploymentData(payload)),
      GetUserInformation(payload.Client_Id),
    ]);

    if (!userInfo) {
      throw new Error("User information not found");
    }

    const {
      UpdatedAt,
      CreatedAt,
      updatedAt,
      createdAt,
      ...rest
    } = userInfo;

    dispatch(
      UpdateFetchedInformation({
        ...rest,
        UpdatedAt: UpdatedAt ? normalizeDate(UpdatedAt) : null,
        CreatedAt: CreatedAt ? normalizeDate(CreatedAt) : null,
      })
    );

    Router.push("/PDR");
  } catch (error) {
    console.error("UpdatePopup Error:", error);

    SetActionStatusMessage("Something went wrong. Please try again.");
  }
};


  const ExtendTimeSheet = async (a: any) => {
SetActionStatusMessage("Please Wait Working On Time Sheet Extention")
    const CurrentMonth = `${new Date().getFullYear()}-${new Date().getMonth() + 2}`
    const DateofToday = new Date().toLocaleDateString('In-en')
    const DateOfCurrentDay = new Date()
    const LastDateOfMonth = new Date(DateOfCurrentDay.getFullYear(), DateOfCurrentDay.getMonth() + 1, 0)
      .toLocaleDateString('en-IN');
    const PostTimeSheet: any = await TestInserTimeSheet(DateofToday, LastDateOfMonth, ExtendInfo.Status, ExtendInfo.Address, ExtendInfo.contact, ExtendInfo.name, ExtendInfo.PatientName, ExtendInfo.Patient_PhoneNumber, ExtendInfo.RreferralName, ExtendInfo.HCA_Id, ExtendInfo.Client_Id, ExtendInfo.HCA_Name, ExtendInfo.HCAContact, ExtendInfo.
      hcpSource, ExtendInfo.provider, ExtendInfo.payTerms, ExtendInfo.cTotal, ExtendInfo.cPay, ExtendInfo.hcpTotal, ExtendInfo.hcpPay, CurrentMonth, ["P"], TimeStamp, ExtendInfo.invoice, ExtendInfo.Type)
  

    if(PostTimeSheet.success===true){
     
       SetActionStatusMessage("TimeSheet Succesfully Extended")
       const Timer=setInterval(()=>{
         setshowExtendPopup(false)
         SetActionStatusMessage("")
       },2000)
       return ()=>clearInterval(Timer)
    }
    
  }
  
  const HCA_List = Finel.filter(
    (each: any) =>
      each.userType === "healthcare-assistant" && each.Status !== "Assigned"
  );

  const TimeSheet_Info = FinelTimeSheet.find(
    (each) => each.Client_Id === TimeSheet_UserId
  );

  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();

  const handleStatusClick = (day: number) => {
    if (!TimeSheet_Info) return;
    const updatedTimeSheet = [...(TimeSheet_Info.TimeSheet || [])];
    const clickedDate = new Date(selectedYear, selectedMonth, day);
    const existingRecordIndex = updatedTimeSheet.findIndex((t) => {
      const parsed = parseEnInDate(t.date);
      return (
        parsed.getDate() === clickedDate.getDate() &&
        parsed.getMonth() === clickedDate.getMonth() &&
        parsed.getFullYear() === clickedDate.getFullYear()
      );
    });
    if (existingRecordIndex > -1) {
      const currentStatus = updatedTimeSheet[existingRecordIndex].status;
      const nextStatus =
        statusCycle[
          (statusCycle.indexOf(currentStatus) + 1) % statusCycle.length
        ];
      updatedTimeSheet[existingRecordIndex].status = nextStatus;
    } else {
      updatedTimeSheet.push({
        date: clickedDate.toLocaleDateString("en-IN"),
        status: "Present",
      });
    }
    TimeSheet_Info.TimeSheet = updatedTimeSheet;
    setClientsInformation([...ClientsInformation]);
  };


const handleDeleteClick = async (client: any) => {
  if (
    deleteTargetId?.Client_Id === client?.Client_Id &&
    deleteTargetId?.Month === client?.Month
  ) {
    return;
  }

  try {
    if (!client?.Client_Id || !client?.Month || !client?.HCA_Id) {
      SetActionStatusMessage("Invalid PDR information");
      return;
    }

    setDeleteTargetId(client);
    SetActionStatusMessage("Please wait... Deleting PDR");

    const response = await axios.delete("/api/PDR/DeletePDR", {
      data: {
        ClientId: client.Client_Id,
        Month: client.Month,
        HCA_Id: client.HCA_Id,
        ImpValue: "Admin",
      },
    });

    if (response.data.success) {
      setClientsInformation((prev) =>
        prev.filter(
          (each: any) =>
            !(
              each.ClientId === client.Client_Id &&
              each.Month === client.Month
            )
        )
      );

      SetActionStatusMessage(
        "PDR deleted and HCA status updated successfully"
      );
    } else {
      throw new Error(response.data.message || "Failed to delete PDR");
    }

  } catch (error: any) {
    console.error("Delete PDR Error:", error);

    SetActionStatusMessage(
      error.response?.data?.message || error.message || "Failed to delete PDR"
    );
  } finally {
    setDeleteTargetId(null);
  }
};


  // const confirmDelete = async(selectedReason: string) => {
  //   if (deleteTargetId) {
  //       SetActionStatusMessage("Please Wait Deleting Placement...")

  //          const UpdateHcaStatus= await UpdateHCAnstatus(deleteTargetId?.HCA_Id,"Available")
  //        const UpdateStatus=await UpdateUserContactVerificationstatus(deleteTargetId.Client_Id,"Converted")
  //          const DeleteTimeSheetData=await DeleteDeployMent(deleteTargetId.Client_Id)
  //          const PostTimeSheet:any = await InserTerminationData(deleteTargetId.Client_Id, deleteTargetId?.HCA_Id, deleteTargetId.name, deleteTargetId.email, deleteTargetId.contact,deleteTargetId.location, deleteTargetId.role, deleteTargetId.HCAContact, deleteTargetId.TimeSheet)
               
  //               if(DeleteTimeSheetData.success===true){
  //         SetActionStatusMessage("Seccessfully Deleted Placement")

  //               }
           
  //   }
  //   setShowDeletePopup(false);
  //   setDeleteTargetId(null);
  // };


const FilterFinelTimeSheet = FinelTimeSheet.filter((each: any) => {
  const search = SearchResult?.toLowerCase() || "";

  const name = each.name?.toLowerCase() || "";
  const email = each.email?.toLowerCase() || "";
  const contact = each.contact?.toLowerCase() || "";
  const role = each.role?.toLowerCase() || "";

  if (!each.StartDate) return false;

  const [day, month, year] = each.StartDate.split("/").map(Number);
  if (!month || !year) return false;

  const matchesMonth =
    !SearchMonth || month === Number(SearchMonth);

  const matchesYear =
    !SearchYear || year === Number(SearchYear);

  const matchesSearch =
    !search ||
    name.includes(search) ||
    email.includes(search) ||
    contact.includes(search) ||
    role.includes(search);

  return matchesSearch && matchesMonth && matchesYear;
});



const handleLogout = () => {
  dispatch(Update_Main_Filter_Status(""))
  Router.replace('/DashBoard'); 
       
};

  const handleMainLogout = async () => {
    localStorage.removeItem("UserId");
    Router.prefetch("/");
    Router.push("/");
  };



  if (isChecking) {
    return (
    <LoadingData/>

    );
  }

  const monthNames = Array.from({ length: 12 }, (_, i) =>
    new Date(0, i).toLocaleString("default", { month: "long" })
  );


  const filteredClients = FilterFinelTimeSheet.filter(client =>
 client.PDRStatus === activeTab&&client.Team===activeTeam
);
const GetMonthFreshData = async (r: string) => {
  try {
     setIsSwitchingMonth(true);
  SetActionStatusMessage("Please Wait Fetching Data...")
   
    dispatch(UpdateMonthFilter(r)); 
`${SearchYear}-${r}`
   

       const UpdatedData:any=await GetTimeSheetInfoforPdr(r, SearchYear)
    
      setClientsInformation(UpdatedData ?? []);
       setIsSwitchingMonth(false);
        SetActionStatusMessage("Data Updated Successfully")
  } catch (error) {
    console.error("GetMonthFreshData Error:", error);
    SetActionStatusMessage("Failed to fetch data. Please try again.");
  }
};

 return (
<div className="w-full min-h-screen bg-gradient-to-br from-[#f9fbfa] via-[#f0fdfa] to-[#ecfeff] flex flex-col gap-4 sm:gap-6 lg:gap-8 p-3 sm:p-4 md:p-6 lg:p-8 relative overflow-hidden">


  <div className="absolute inset-0 -z-10">
    <div className="absolute top-[10%] left-[15%] w-[300px] h-[300px] bg-emerald-100/40 rounded-full blur-3xl"></div>
    <div className="absolute bottom-[5%] right-[10%] w-[250px] h-[250px] bg-cyan-100/30 rounded-full blur-3xl"></div>
  </div>

  
  <LoadingPopup
    open={isSwitchingMonth}
    title="Switching Month"
    description="Updating dashboard data..."
  />
<div className="flex flex-col xl:flex-row justify-between xl:items-center gap-4 lg:gap-6 bg-white/90 backdrop-blur-xl rounded-2xl shadow-[0_6px_30px_rgba(0,0,0,0.08)] border border-gray-100 p-4 sm:p-5 lg:p-6">
    <div>
      <h1 className="text-3xl font-extrabold text-gray-800 tracking-tight">🩺 Patient Daily Record</h1>
      <p className="text-gray-500 text-sm mt-1">Monitor, manage, and complete pending PDRs with ease.</p>
    </div>
    <div className="inline-flex rounded-2xl bg-gray-100 p-1.5 shadow-inner">
      {teams.map((team:any) => (
        <button
          key={team}
          onClick={() => setActiveTeam(team)}
          className={`rounded-xl px-6 py-2.5 cursor-pointer text-sm font-semibold transition-all duration-200 ${
            activeTeam === team
      ? "bg-white text-pink-600 border border-pink-600 shadow-md scale-105"
      : "text-gray-600 hover:bg-white hover:text-pink-600"
          }`}
        >
          { `Team${team}`}
        </button>
      ))}
    </div>
    <div className="relative w-full sm:w-[320px]">
      <input
        type="search"
        placeholder="Search clients..."
        onChange={(e: any) => setSearchResult(e.target.value)}
        className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-gradient-to-r from-white to-gray-50 border border-gray-200 focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 outline-none shadow-sm hover:shadow-md transition-all"
      />
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="absolute left-3.5 top-2.5 w-5 h-5 text-gray-400"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth="1.5"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z"
        />
      </svg>
    </div>
     <div className='flex items-center'>
          <button
            onClick={handleLogout}
            className="flex cursor-pointer items-center gap-2 w-full sm:w-auto justify-center px-4 py-2 bg-gradient-to-br from-[#00A9A5] to-[#005f61] hover:from-[#01cfc7] hover:to-[#00403e] text-white rounded-xl font-semibold shadow-lg transition-all duration-150"
          >
          DashBoard
          </button>
          <button
                onClick={handleMainLogout}
                className="
                  w-full px-4 py-2.5
                  text-sm flex items-center gap-2
                  text-red-600
                  hover:bg-red-50
                  font-medium
                "
              >
                <LogOut size={16} /> Logout
              </button>
              </div>
  </div>


  {filteredClients.length === 0?
    <div className="flex flex-col items-center justify-center text-center gap-8 h-[65vh] rounded-3xl bg-white/70 backdrop-blur-xl border border-emerald-100 shadow-[0_8px_40px_rgba(16,185,129,0.08)] p-16">
      <h2 className="text-4xl font-extrabold text-gray-800">
        No Pending <span className="text-emerald-600">PDRs</span> Found
      </h2>
      <p className="text-gray-500 text-lg">
        Everything looks clear. You can review past verifications under{" "}
        <span className="font-semibold text-emerald-700">Terminations</span>.
      </p>
      <button className="mt-4 px-10 cursor-pointer py-3 text-sm font-semibold bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-full shadow-md hover:shadow-lg hover:scale-[1.04] transition-all duration-300"  onClick={() => setActiveTab(true)}>
       Check Complited PDR's
      </button>
    </div>
 :



    <div className="flex flex-col gap-6 bg-white/80 backdrop-blur-xl border border-gray-100 rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.05)] p-8 transition-all hover:shadow-[0_12px_60px_rgba(0,0,0,0.08)]">


<div className="flex flex-col gap-4 mb-6 border-b border-gray-200 pb-4 sm:flex-row sm:items-center sm:justify-between">

  <h3 className="text-lg sm:text-xl font-semibold text-gray-800">
    PDR List
  </h3>
 <div className="flex justify-center">
  {ActionStatusMessage && (
    <div
      className={`inline-flex items-center gap-3 px-5 py-3 rounded-2xl shadow-lg border transition-all duration-300
        ${
          ActionStatusMessage.toLowerCase().includes("please wait")
            ? "bg-blue-50 border-blue-200 text-blue-700"
            : ActionStatusMessage.toLowerCase().includes("success")
            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
            : ActionStatusMessage.toLowerCase().includes("failed")
            ? "bg-red-50 border-red-200 text-red-700"
            : "bg-gray-50 border-gray-200 text-gray-700"
        }`}
    >
      {ActionStatusMessage.toLowerCase().includes("please wait") ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : ActionStatusMessage.toLowerCase().includes("success") ? (
        <CheckCircle2 className="w-5 h-5" />
      ) : (
        <AlertCircle className="w-5 h-5" />
      )}

      <span className="font-medium">{ActionStatusMessage}</span>
    </div>
  )}
</div>
<div className="flex flex-wrap items-center gap-2 sm:gap-4 w-full sm:w-auto">
   <div className="w-full sm:w-[130px]">
     {/* <label className="block text-xs font-semibold text-gray-600 mb-1">
       Month
     </label> */}
 
     <select
       value={SearchMonth}
       onChange={(e) => GetMonthFreshData(e.target.value)}
       className="
         w-full h-[44px] rounded-xl
         border border-gray-300
         px-4 text-sm bg-white text-gray-800
         focus:outline-none focus:ring-2 focus:ring-indigo-500
         focus:border-transparent transition-all
       "
     >
       <option value="">All Months</option>
       {[...Array(12)].map((_, i) => (
             <option key={i} value={`${i + 1}`}>
               {new Date(0, i).toLocaleString("default", { month: "long" })}
             </option>
           ))}
     </select>
   </div>
   
     
 <div >
     {/* <label className="block text-xs font-semibold text-gray-600 mb-1">
       Year
     </label> */}
 
     <select
       value={SearchYear}
       onChange={async (e) => {
         const year = e.target.value;
         dispatch(UpdateYearFilter(year));
         setIsSwitchingMonth(true);
         SetActionStatusMessage("Please Wait Fetching Data...");
         try {
           const updatedData: any = await GetTimeSheetInfoforPdr(SearchMonth, year);
           setClientsInformation(updatedData ?? []);
           SetActionStatusMessage("Data Updated Successfully");
         } catch (error) {
           console.error("Year filter error:", error);
           SetActionStatusMessage("Failed to fetch data. Please try again.");
         } finally {
           setIsSwitchingMonth(false);
         }
       }}
       className="
         w-full rounded-xl border border-gray-300
         px-4 py-3 text-sm bg-white text-gray-800
         focus:outline-none focus:ring-2 focus:ring-indigo-500
         focus:border-transparent transition-all
       "
     >
       <option value="">All Years</option>
       {years.map((year) => (
         <option key={year} value={year}>
           {year}
         </option>
       ))}
     </select>
   </div>
    <div className="flex flex-wrap rounded-lg border border-gray-200 bg-gray-100 p-1 w-full sm:w-auto">
      <button
        onClick={() => setActiveTab(false)}
        className={`px-4 py-1.5 text-sm font-medium cursor-pointer rounded-md transition
          ${
            !activeTab
              ? "bg-emerald-600 text-white shadow"
              : "text-gray-600 hover:bg-white"
          }`}
      >
        Pending PDRs
      </button>

      <button
        onClick={() => setActiveTab(true)}
        className={`px-4 py-1.5 text-sm font-medium cursor-pointer rounded-md transition
          ${
            activeTab
              ? "bg-emerald-600 text-white shadow"
              : "text-gray-600 hover:bg-white"
          }`}
      >
        Completed PDRs
      </button>
    </div>

    {/* Count */}
    <span className="text-sm text-gray-500">
      Total:
      <span className="ml-1 font-semibold text-emerald-600">
        {filteredClients.length}
      </span>
    </span>
  </div>
</div>

{/* Desktop - Existing Table */}
<div className="hidden lg:block overflow-x-auto rounded-2xl border border-gray-100 shadow-inner">
  <table className="w-full min-w-[700px] md:min-w-[900px] text-xs sm:text-sm text-left text-gray-700">
    <thead className="bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-600 text-white uppercase text-[10px] sm:text-xs font-semibold tracking-wider whitespace-nowrap">
      <tr>
        <th className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">S.No</th>
        <th className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">Client Name</th>
        <th className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">Patient Name</th>
        <th className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">HCP Name</th>
        <th className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">Contact</th>
        <th className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">Location</th>
         <th className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">Team</th>
        <th className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 text-center">
          Status
        </th>
        <th className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 text-center">
          PDR
        </th>
      </tr>
    </thead>

    <tbody>
      {[...filteredClients].reverse().map((c, i) => (
        <tr
          key={i}
          className="border-b border-gray-200 hover:bg-gradient-to-r hover:from-emerald-50 hover:to-cyan-50 transition-all duration-300"
        >
          <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 font-semibold text-gray-900 whitespace-nowrap">
            {i + 1}
          </td>

          <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 font-semibold text-gray-900 whitespace-nowrap">
            {c.name}
          </td>

          <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 font-semibold text-gray-900 whitespace-nowrap">
            {c.PatientName}
          </td>

          <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 font-semibold text-gray-900 whitespace-nowrap">
            {GetHCPFullName(UserFullInfo,c.HCA_Id)}
          </td>

          <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap">
            {c.contact}
          </td>

          <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 text-gray-600 max-w-[180px] lg:max-w-[250px] truncate">
            {c.location}
          </td>
           <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 text-gray-600 max-w-[180px] lg:max-w-[250px] truncate">
             <div className="relative rounded-lg px-2 py-3 text-center" >
                   <p className="inline-flex items-center justify-center rounded-full bg-pink-100 px-3 py-1 text-xs font-bold text-pink-700">
                     {c.Team}
                   </p>
           
                 
           
          
                 </div>
          </td>

          <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 bg-emerald-100/80 text-emerald-700 rounded-full px-2 sm:px-3 py-1 shadow-sm whitespace-nowrap">
              <CircleCheckBig className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
              <span className="text-[10px] sm:text-xs font-medium">
                Converted
              </span>
            </div>
          </td>

          <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 text-center">
            <div className="flex items-center justify-center gap-1">
              <button
                type="button"
                onClick={() => updatePopup(c)}
                className="p-2 rounded-full bg-emerald-100 text-emerald-600 hover:bg-emerald-200 hover:scale-105 transition-all duration-300"
                aria-label={c.PDRStatus ? "View PDR" : "Update PDR"}
                title={c.PDRStatus ? "View PDR" : "Update PDR"}
              >
                {c.PDRStatus ? (
                  <Eye size={16} className="sm:w-[18px] sm:h-[18px]" />
                ) : (
                  <SquarePen size={16} className="sm:w-[18px] sm:h-[18px]" />
                )}
              </button>

              {!c.PDRStatus && (
                <button
                  type="button"
                  onClick={() => handleDeleteClick(c)}
                  disabled={
                    deleteTargetId?.Client_Id === c.Client_Id &&
                    deleteTargetId?.Month === c.Month
                  }
                  className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200 hover:scale-105 transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                  aria-label="Delete pending PDR"
                  aria-busy={
                    deleteTargetId?.Client_Id === c.Client_Id &&
                    deleteTargetId?.Month === c.Month
                  }
                  title="Delete"
                >
                  {deleteTargetId?.Client_Id === c.Client_Id &&
                  deleteTargetId?.Month === c.Month ? (
                    <Loader2 size={16} className="sm:w-[18px] sm:h-[18px] animate-spin" />
                  ) : (
                    <Trash size={16} className="sm:w-[18px] sm:h-[18px]" />
                  )}
                </button>
              )}
            </div>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>

{/* Mobile & Tablet Cards */}
<div className="lg:hidden space-y-4">
  {[...filteredClients].reverse().map((c, i) => (
    <div
      key={i}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4"
    >
      <div className="flex items-center justify-between mb-4">
        <span className="font-bold text-emerald-600">
          #{i + 1}
        </span>

        <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-700 rounded-full px-3 py-1 text-xs">
          <CircleCheckBig size={14} />
          Converted
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-xs text-gray-500">Client Name</p>
          <p className="font-semibold">{c.name}</p>
        </div>

        <div>
          <p className="text-xs text-gray-500">Patient Name</p>
          <p className="font-semibold">{c.PatientName}</p>
        </div>

        <div>
          <p className="text-xs text-gray-500">HCP Name</p>
          <p className="font-semibold">{GetHCPFullName(UserFullInfo,c.HCA_Id)}</p>
        </div>

        <div>
          <p className="text-xs text-gray-500">Contact</p>
          <p>{c.contact}</p>
        </div>

        <div>
          <p className="text-xs text-gray-500">Location</p>
          <p>{c.location}</p>
        </div>
      </div>

      <div className="flex gap-2 mt-4">
        <button
          type="button"
          onClick={() => updatePopup(c)}
          className="px-4 py-2 flex items-center justify-center gap-2 rounded-xl font-medium bg-emerald-100 text-emerald-700 border border-emerald-200 hover:bg-emerald-200 transition-all"
          aria-label={c.PDRStatus ? "View PDR" : "Update PDR"}
        >
          {c.PDRStatus ? (
            <>
              <Eye size={18} />
              View PDR
            </>
          ) : (
            <>
              <SquarePen size={18} />
              Update PDR
            </>
          )}
        </button>

        {!c.PDRStatus && (
          <button
            type="button"
            onClick={() => handleDeleteClick(c)}
            disabled={
              deleteTargetId?.Client_Id === c.Client_Id &&
              deleteTargetId?.Month === c.Month
            }
            className="px-4 py-2 flex items-center justify-center gap-2 rounded-xl font-medium bg-red-100 text-red-600 hover:bg-red-200 transition-all disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Delete pending PDR"
            aria-busy={
              deleteTargetId?.Client_Id === c.Client_Id &&
              deleteTargetId?.Month === c.Month
            }
            title="Delete"
          >
            {deleteTargetId?.Client_Id === c.Client_Id &&
            deleteTargetId?.Month === c.Month ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Trash size={18} />
            )}
          </button>
        )}
      </div>
    </div>
  ))}
</div>
    </div>
 }
</div>




    );
};

export default ClientTable;
