"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Stethoscope, Shirt, CircleX, Search, X, ChevronsRight, Info, Minimize2 } from "lucide-react";
import { GetInvoiceLength, GetReasonsInfoInfo, GetRegidterdUsers, GetTerminationInfo, GetTerminationInfoForTerminationPage, GetUserInformation, GetUsersFullInfo, InsertDeployment, PostInvoiceFromDeployment, PostRefundRequest, UpdateClientAttendanceStatus, updateServicePrice } from "@/Lib/user.action";
import { LoadingData } from "../Loading/page";
import { Placements_Filters, filterColors, months, years } from "@/Lib/Content";
import { AssignSuitableIcon, getDaysBetween, getDaysInMonth, rupeeToNumber } from "@/Lib/Actions";
import { useDispatch, useSelector } from "react-redux";
import { UpdateMonthFilter, UpdateYearFilter } from "@/Redux/action";
import { useRouter } from "next/navigation";
import RefundPopup from "../RefundRequestPopup/page";
import axios from "axios";
let terminationCache: any[] | null = null;
let ReplacementReasonsCache: any[] | null = null;
let RegisredUsersCache: any[] | null = null;
let CompliteInfoCache: any[] | null = null;
interface TerminationData {
  id: string;
  clientName: string;
  contact: string;
  location: string;
  hcaName: string;
  status: "Active" | "Inactive" | "Terminated";
}

const TerminationTable: React.FC = () => {
  const [placements, setPlacements] = useState<any[]>([]);
  const [ShowRefundRequrstPopUp, setShowRefundRequrstPopUp] = useState(false)
  const [showWarning, setShowWarning] = useState(false);
    const [selectedClient, setselectedClient] = useState<any>()
  const [ReplacementReasons, setReplacementReasons] = useState<any[]>([]);
  const [updateServiceCharge, setUpdateServiceCharge] = useState(false);
  const [rawData, setRawData] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [HeadingSearch, setHeadingSearch] = useState('')
  const [ActionStatusMessage, SetActionStatusMessage] = useState<any>("");
    const [AttenseceInformation, setAttenseceInformation] = useState<any>()
    const [ParticularDate, SetParticularDate] = useState<any>()
  const now = new Date();
  const [selectedDate, setSelectedDate] = useState("");
  const [lastDateOfMonth, setLastDateOfMonth] = useState("");
  const [selectedEndDate, setSelectedEndDate] = useState("");
  const [serviceCharge, setServiceCharge] = useState("");
   const [showTimeSheet, setShowTimeSheet] = useState(false)
   const [attendanceInfo,setAttendenceInfo]=useState<any>()
    const [ClientAttendanceInfo,setClientAttendanceInfo]=useState<any>()
  const [showExtendPopup, setshowExtendPopup] = useState(false)
  const [showFullMonth,setShowFullMonth]=useState(false)
  const [isChecking, setIsChecking] = useState(true);
  const [showPopup, setShowPopup] = useState(false);
  const [popupInfo, setPopupInfo] = useState("");
  const [ExtendInfo, setExtendInfo] = useState<any>({})
  const TimeStamp = useSelector((state: any) => state.TimeStampInfo)
  const month = useSelector((state: any) => state.FilterMonth)
  const year = useSelector((state: any) => state.FilterYear)
    const [status, setStatus] = useState("Active");
      const [ShowUpdateAttendece, SetShowUpdateAttendece] = useState(false)
       const [AbsentReason, setAbsentReason] = useState("")
         const [EditDate, setEditDate] = useState<any>()
  
  const Impusers=useSelector((state:any)=>state.AdminFullInfo)
  const dispatch = useDispatch()
const router=useRouter()
const RegisterdUsers=useSelector((state:any)=>state.AdminUsers)
const DeploymentInfo=useSelector((state:any)=>state.AdminDeployment)
const users=useSelector((state:any)=>state.AdminFullInfo)
const hasData = users?.length > 0 && RegisterdUsers?.length > 0;
 const loggedInEmail = useSelector((state: any) => state.LoggedInEmail)
  useEffect(() => {
    const Fetch = async () => {
      try {
        if (!hasData) {
          router.replace("/");
        }
        if (terminationCache) {
          setPlacements(terminationCache);
          
          setReplacementReasons(ReplacementReasonsCache ?? [])
          setIsChecking(false);
          return;
        }

    const [FetchData, ReplacementReasons] = await Promise.all([
  GetTerminationInfoForTerminationPage(month, year),
  GetReasonsInfoInfo()
]);

        ReplacementReasonsCache = ReplacementReasons ?? []

        
        const Result = FetchData?.map((each: any) => ({
          
          ClientId: each.ClientId,
          HCA_Id: each.HCAid,
          clientName: each.ClientName,
          contact: each.HCAContact,
          location: each.Adress,
          hcaName: each.HCAName,
          TimeSheetAttendence: each.Attendence,
          ClientAttendance: each.ClientAttendance,
    
          status: "Terminated",
              StartDate:each.StartDate,
  ServiceCharge:Number(each.ServiceCharge),
   EndDate:each.EndDate,

        })) ?? [];


        setPlacements(Result);
        setReplacementReasons(ReplacementReasons ?? [])
        setIsChecking(false);
      } catch (err) {
        setIsChecking(false);
      }
    };

    Fetch();
  }, [month, year, hasData]);
  const NumberOfDaysInMonth = getDaysInMonth(
    Number(month),
    Number(year)
  );

    const PostRefunRequest = async (data: any) => {

    try {

      SetActionStatusMessage("Please Wait....");

      const response = await axios.post("/api/RefundRequest", {
        data
      });

      if (!response.data.success) {
        SetActionStatusMessage("Refund Request already submitted for this client. You will be notified once the status is updated.")
        return
      }

      const updateSalary = await PostRefundRequest(
        data,
        loggedInEmail,

      );

      if (updateSalary?.success) {



        const phoneNumber = "U04S43V513N";
        const message =


          await axios.post("/api/Slack", {
            userIds: phoneNumber,
            message: `Dear Managment, Kindly requesting Refund Request update for Client ${data?.ClientName}. Please check notification in the application. Thank you.`,
          });
        SetActionStatusMessage(
          "Refund Request request submitted to management. You will be notified once the status is updated."
        )

      }
    } catch (error) {
      console.error("Salary update error:", error);
      SetActionStatusMessage("Something went wrong. Please try again.");
    }
  };
  const GetHCPFullName = (A: any) => {
  if (!Impusers?.length || !A) return "";

  const info = Impusers
    ?.map((each: any) => each?.HCAComplitInformation)
    ?.find((info: any) => info?.UserId === A);

  if (!info) return "";

  const fullName = [
    info.HCPSurName,
    info.HCPFirstName,
    info.LastName,
  ]
    .filter(Boolean)
    .join(" ");

  return fullName;
};
  const GetHCPGender = (A: any) => {
    if (!users?.length || !A) return "Not Entered";

    const address =
      users
        ?.map((each: any) => each?.HCAComplitInformation)
        ?.find((info: any) => info?.UserId === A)
      ?.['Gender'] || "Not Provided";

    return address ?? "Not Entered";
  };


  const GetHCPType = (A: any) => {
    if (!RegisterdUsers?.length || !A) return "Not Entered";

    const CurrentPreviewUserType: any =
      RegisterdUsers.filter((each: any) => each.userId === A)

    return CurrentPreviewUserType[0]?.PreviewUserType ?? "Not Entered";
  };

  const handleDelete = (id: string) => {
    setPlacements((prev) => prev.filter((placement) => placement.id !== id));
  };

  const UpdatePopup = async (a: any) => {
    setshowExtendPopup(true)
    setExtendInfo(a)

  }

  const GetPatientName = (A:any) => {
  const filtered = RegisterdUsers?.find(
    (each: any) => each.userId === A
  );

  return filtered
};
//   const ExtendTimeSheet = async () => {
//    
    
 
    
//     try {
//       SetActionStatusMessage("Please Wait Working On Service Extention");

//       if (!ExtendInfo?.
// ClientId
// ) {
//         throw new Error("Invalid client information");
//       }

//       const GetInfo = await GetUserInformation(ExtendInfo.ClientId);
//            const HCPInfo = await GetUserInformation(ExtendInfo.HCA_Id);



//       const startDateObj = new Date(selectedDate);
//       const endDateObj = new Date(selectedEndDate);

//       const StarteDate = startDateObj.toLocaleDateString("en-IN");
//       const LastDate = endDateObj.toLocaleDateString("en-IN");

//       const currentMonth = `${startDateObj.getFullYear()}-${startDateObj.getMonth() + 1}`;

//       const CareTakerCharges = serviceCharge || GetInfo?.serviceCharges;

//       // Update service price if provided
//       if (serviceCharge) {
//         await updateServicePrice(ExtendInfo.ClientId, serviceCharge);
//       }

//       const attendance = [
//         {
//           AttendenceDate: new Date().toISOString().split("T")[0],
//           HCPAttendence: true,
//           AdminAttendece: true,
//         },
//       ];
//       const today: any = new Date().getDate();

//       const ClientAttendece = [
//         {
//           AttendenceDate: today,
//           AttendeceStatus: "Present",
//         },
//       ];

//   

//       const deploymentRes = await InsertDeployment(
//         StarteDate,
//         LastDate,
//         "Active",
//         ExtendInfo.location,
//         ExtendInfo.contact,
//         ExtendInfo.clientName, 
//         GetInfo.patientName,
//         GetInfo.patientPhone,
//         GetInfo.Source,
//         ExtendInfo.HCA_Id,
//         ExtendInfo.ClientId,
//         HCPInfo.FirstName,
//         HCPInfo.ContactNumber,
//         "Google",
//         "Not Provided",
//         "PP",
//         "21000",
//         "700",
//         "1800",
//         CareTakerCharges,
//         currentMonth,
//         attendance,
//         TimeStamp,
//         "",
//         ExtendInfo.Type,
//         CareTakerCharges,
//         ClientAttendece
//       );

//       const UpdatedData = {
//         userId: ExtendInfo.ClientId,
//         serviceLocation: ExtendInfo.location,
//         FirstName: ExtendInfo.clientName,
//         patientName:GetInfo.patientName,//Required for Invoice
//         ContactNumber: ExtendInfo.contact,
//         Email: GetInfo.Email,//Required for Invoice
//         serviceCharges: CareTakerCharges,
//         RegistrationFee: 0,
//       };

//       const CompliteInvoiceInfo = await PostInvoiceFromDeployment(
//         UpdatedData,
//         0,
//         "",
//         StarteDate,
//         LastDate
//       );

//       if (CompliteInvoiceInfo?.success) {
//         SetActionStatusMessage(CompliteInvoiceInfo.message);
//       }

//       if (deploymentRes?.success) {
//         SetActionStatusMessage("TimeSheet Successfully Extended");

//         setTimeout(() => {
//           setshowExtendPopup(false);
//           setSelectedDate("");
//           SetActionStatusMessage("");
//         }, 2000);
//       }
//     } catch (error: any) {
//       console.error("ExtendTimeSheet Error:", error);
//       SetActionStatusMessage(
//         error?.message || "Something went wrong while extending timesheet"
//       );
//     }
//   };


const ExtendTimeSheet = async () => {


try {
SetActionStatusMessage("Please Wait Working On Service Extention");


if (!ExtendInfo?.ClientId) {
  throw new Error("Invalid client information");
}   

const invoiceList:any=await GetInvoiceLength()


// const [GetInfo, HCPInfo] = await Promise.all([
//   GetUserInformation(ExtendInfo.ClientId),
//   GetUserInformation(ExtendInfo.HCA_Id),
// ]);
const GetInfo = GetPatientName(ExtendInfo.ClientId);
const HCPInfo =GetPatientName(ExtendInfo.ClientId);

if (!GetInfo || !HCPInfo) {
  throw new Error("Failed to fetch user information");
}

const startDateObj = new Date(selectedDate);
const endDateObj = new Date(selectedEndDate);

const StarteDate = startDateObj.toLocaleDateString("en-IN");
const LastDate = endDateObj.toLocaleDateString("en-IN");

const currentMonth = `${startDateObj.getFullYear()}-${startDateObj.getMonth() + 1}`;

const CareTakerCharges = serviceCharge || GetInfo?.serviceCharges;

// Update service price if provided
if (serviceCharge) {
  await updateServicePrice(ExtendInfo.ClientId, serviceCharge);
}

const todayISO = new Date().toISOString().split("T")[0];
const todayDate = new Date().getDate();

const attendance = [
  {
    AttendenceDate: todayISO,
    HCPAttendence: true,
    AdminAttendece: true,
  },
];

const ClientAttendece = [
  {
    AttendenceDate: todayDate,
    AttendeceStatus: "Present",
  },
];



const deploymentRes = await InsertDeployment(
  StarteDate,
  LastDate,
  "Active",
  ExtendInfo.location,
  ExtendInfo.contact,
  ExtendInfo.clientName,
  GetInfo.patientName,
  GetInfo.patientPhone,
  GetInfo.Source,
  ExtendInfo.HCA_Id,
  ExtendInfo.ClientId,
  HCPInfo.FirstName,
  HCPInfo.ContactNumber,
  "Google",
  "Not Provided",
  "PP",
  "21000",
  "700",
  "1800",
  GetPatientName(ExtendInfo.ClientId)?.MonthlyServiceCharge || CareTakerCharges,
  currentMonth,
  attendance,
  TimeStamp,
  "",
  ExtendInfo.Type,
  GetPatientName(ExtendInfo.ClientId)?.MonthlyServiceCharge || CareTakerCharges,
  ClientAttendece,
  ExtendInfo.ServiceState,
  
  {}
);

const UpdatedData = {
  userId: ExtendInfo.ClientId,
  serviceLocation: ExtendInfo.location,
  FirstName: ExtendInfo.clientName,
  patientName: GetInfo.patientName, // Required for Invoice
  ContactNumber: ExtendInfo.contact,
  Email: GetInfo.Email, // Required for Invoice
  serviceCharges:GetPatientName(ExtendInfo.ClientId)?.MonthlyServiceCharge || CareTakerCharges,
  MonthlyPayment:GetPatientName(ExtendInfo.ClientId)?.MonthlyServiceCharge ?true:false,
  RegistrationFee: 0,
};
 const invoiceNo = `#INV_${(invoiceList??0) + 1}_${month}_${year}`;
const CompliteInvoiceInfo = await PostInvoiceFromDeployment(
  UpdatedData,
  0,
  invoiceNo,
  StarteDate,
  LastDate
);

if (CompliteInvoiceInfo?.success) {
  SetActionStatusMessage(CompliteInvoiceInfo.message);
}

if (deploymentRes?.success) {
  SetActionStatusMessage("TimeSheet Successfully Extended");

  setTimeout(() => {
    setshowExtendPopup(false);
    setSelectedDate("");
    SetActionStatusMessage("");
  }, 2000);
}

} catch (error: any) {
console.error("ExtendTimeSheet Error:", error);
SetActionStatusMessage(
error?.message || "Something went wrong while extending timesheet"
);
}
};
  if (isChecking) {
    return (
      <LoadingData />

    );
  }

  const FilterValues =
    placements?.filter((item) => {
      const searchText = search?.toLowerCase() || "";

      const matchesSearch =
        !searchText ||
        item.clientName?.toLowerCase().includes(searchText) ||
        item.patientName?.toLowerCase().includes(searchText) ||
        item.invoice?.toLowerCase().includes(searchText) ||
        item.clientPhone?.includes(searchText);

      if (!item.StartDate) return false;

      const [, itemMonth, itemYear] = item.StartDate.split("/");

      const matchesMonth = month
        ? Number(itemMonth) === Number(month)
        : true;

      const matchesYear = year
        ? Number(itemYear) === Number(year)
        : true;

      return matchesSearch && matchesMonth && matchesYear;
    }) || [];
 
  const GetReplacementMessage = (A: any) => {

    const results = ReplacementReasons?.filter((each: any) => each?.HCA_id === A) ?? [];
    if (results.length === 0) {
      return "No Reasond Found.Try Again"
    }

    const firstReason = results[0]?.Reason ?? "";
  const secondReason = results[0]?.EnterdReason ?? "";
  const DateandTime=results[0]?.DateandTime||results[0]?.ReplacementDate||""

if (firstReason && secondReason) {
  return `${firstReason} And ${secondReason}. Replacement Happend On ${DateandTime}`.trim();
}

return `${firstReason}${secondReason}. Replacement Happend On  ${DateandTime}`.trim();


  };
const EditAttendence = async (): Promise<void> => {
  if (!AttenseceInformation?.Client_Id || !EditDate) {
    SetActionStatusMessage("Attendance information is missing");
    return;
  }

  if (!status) {
    SetActionStatusMessage("Please select a valid status");
    return;
  }

  try {
    SetActionStatusMessage("Updating attendance...");

    const payload = {
      Client_Id: AttenseceInformation.Client_Id,
      Client_Name: AttenseceInformation.Client_Name,
      HCA_Id: AttenseceInformation.HCA_Id,
      HCA_Name: AttenseceInformation.HCA_Name,
      date: EditDate,
      status,
      Reason:
        status === "Absent" || status === "Half Day"
          ? AbsentReason
          : "",
      UpdatedBy: loggedInEmail,
    };

   

    const response = await axios.post(
      "/api/UpdateClientAttendanceStatus",
      payload
    );

    if (!response.data?.success) {
      SetActionStatusMessage(
        response.data?.message || "Attendance update failed"
      );
      return;
    }

    // Update local calendar data without reloading
    const updatedAt = response.data.updatedAt;

    setPlacements((prev: any[]) =>
      prev.map((client: any) => {
        if (client.ClientId !== AttenseceInformation.Client_Id) {
          return client;
        }

        const updateMatchingDate = (
          records: any[],
          dateField: string
        ) =>
          (records || []).map((item: any) => {
            const itemDate = String(
              item.dateKey || item[dateField] || ""
            ).split("T")[0];

            if (itemDate !== EditDate) return item;

            return {
              ...item,
              Status: status,
              Reason: payload.Reason,
              UpdatedAt: updatedAt,
              UpdatedBy: loggedInEmail,
            };
          });

        return {
          ...client,

          ClientAttendance: updateMatchingDate(
            client.ClientAttendance,
            "AttendanceDate"
          ),

          TimeSheetAttendence: updateMatchingDate(
            client.TimeSheetAttendence,
            "AttendenceDate"
          ),
        };
      })
    );

// Update selectedClient data for RefundPopup
setselectedClient((prev: any) => {
  if (!prev || prev.ClientId !== AttenseceInformation.Client_Id) {
    return prev;
  }

  const updateMatchingDate = (
    records: any[],
    dateField: string
  ) =>
    (records || []).map((item: any) => {
      const itemDate = String(
        item.dateKey || item[dateField] || ""
      ).split("T")[0];

      if (itemDate !== EditDate) return item;

      return {
        ...item,
        Status: status,
        Reason: payload.Reason,
        UpdatedAt: updatedAt,
        UpdatedBy: loggedInEmail,
      };
    });

  return {
    ...prev,

    ClientAttendance: updateMatchingDate(
      prev.ClientAttendance,
      "AttendanceDate"
    ),

    TimeSheetAttendence: updateMatchingDate(
      prev.TimeSheetAttendence,
      "AttendenceDate"
    ),
  };
});

// Update HCP attendance calendar immediately
setAttendenceInfo((prev: any) => {
  if (!prev) return prev;

  const hcpAttendance =
    status === "Absent" ? false : true;

  const adminAttendance =
    status === "Present" ? true : false;

  const updatedAt = new Date().toISOString();

  return {
    ...prev,

    TimeSheetAttendence: (prev.TimeSheetAttendence || []).map(
      (item: any) => {
        const itemDate = String(
          item.dateKey || item.AttendenceDate || ""
        ).split("T")[0];

        // Update only the selected attendance date
        if (itemDate !== EditDate) return item;

        return {
          ...item,
          HCPAttendence: hcpAttendance,
          AdminAttendece: adminAttendance,
          UpdatedAt: updatedAt,
          UpdatedBy: loggedInEmail,
          Reason: payload.Reason,
        };
      }
    ),
  };
});
    // Update currently displayed attendance modal
    setClientAttendanceInfo((prev: any) => {
      if (!prev) return prev;

      return {
        ...prev,
        ClientAttendance: (prev.ClientAttendance || []).map(
          (item: any) => {
            const itemDate = String(
              item.dateKey || item.AttendanceDate || ""
            ).split("T")[0];

            if (itemDate !== EditDate) return item;

            return {
              ...item,
              Status: status,
              Reason: payload.Reason,
              UpdatedAt: updatedAt,
              UpdatedBy: loggedInEmail,
            };
          }
        ),
      };
    });

    SetActionStatusMessage(
      "Attendance updated successfully in both records"
    );

    setTimeout(() => {
      SetShowUpdateAttendece(false);
      SetActionStatusMessage("");
      setAbsentReason("");
    }, 2000);

  } catch (error: any) {
    console.error("EditAttendence Error:", error);

    SetActionStatusMessage(
      error?.response?.data?.message ||
      error?.message ||
      "Something went wrong while updating attendance"
    );
  }
};
  return (
    <div className="p-2 bg-gray-50 min-h-screen">
      <div className="flex flex-col gap-3 items-stretch md:flex-row md:items-center md:justify-end md:gap-4">
        <div className="relative w-full md:w-auto m-1">
          {ActionStatusMessage && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
              <div className="relative bg-white rounded-xl shadow-2xl px-6 py-5 max-w-md w-full text-center border border-gray-200">
                {/* Close Button */}
                <button
                  onClick={() => SetActionStatusMessage("")}
                  className="absolute top-3 right-3 text-gray-400 hover:text-red-500 transition-colors"
                >
                  ✕
                </button>
                <p className="text-gray-800 font-medium text-base pr-4">
                  {ActionStatusMessage}
                </p>
              </div>
            </div>
          )}
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <header className="sticky top-0 z-30 bg-white border-b w-full">
            <div className="max-w-7xl mx-auto px-2 sm:px-4 md:px-6 py-3">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                {/* Search */}
                <div className="relative w-full md:max-w-sm">
                  <input
                    type="text"
                    placeholder="Search client / phone"
                    className="w-full border border-gray-300 rounded-md py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {/* Search icon */}
                  <svg
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
                  </svg>
                </div>
                <div className="flex flex-col gap-2 w-full md:flex-row md:w-auto md:gap-2 mt-2 md:mt-0">
                  <select
                    className="w-full md:w-auto border px-3 py-2 rounded-md text-sm bg-white"
                    value={month}
                    onChange={(e) => dispatch(UpdateMonthFilter(e.target.value))}
                  >
                    <option value="">All Months</option>
                    {[...Array(12)].map((_, i) => (
                      <option key={i} value={`${i + 1}`}>
                        {new Date(0, i).toLocaleString("default", { month: "long" })}
                      </option>
                    ))}
                  </select>
                  <select
                    className="w-full md:w-auto border px-3 py-2 rounded-md text-sm bg-white"
                    value={year}
                    onChange={(e) => dispatch(UpdateYearFilter(e.target.value))}
                  >
                    <option value="">All Years</option>
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>

              </div>
            </div>
          </header>


          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={14} />
            </button>
          )}
        </div>


        {/* <select
          className="border px-3 py-2 rounded-md text-sm"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          <option value="">All Months</option>
          {[...Array(12)].map((_, i) => (
            <option key={i} value={`${i + 1}`}>
              {new Date(0, i).toLocaleString("default", { month: "long" })}
            </option>
          ))}
        </select>

        <select
          className="border px-3 py-2 rounded-md text-sm"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        >
          <option value="">All Years</option>
          {[...new Set(Result.map((d) => d.Month?.split("-")[0]))].map(
            (y) =>
              y && (
                <option key={y} value={y}>
                  {y}
                </option>
              )
          )}
        </select> */}
      </div>
{showFullMonth && (
<div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-2 md:p-4">
  <div className="bg-white w-full sm:w-[90vw] md:w-[80vw] lg:w-[60vw] h-[85vh] sm:h-[82vh] md:h-[80vh] lg:h-[76vh] max-w-4xl rounded-xl shadow-xl overflow-hidden flex flex-col">
    <div className="flex items-center justify-between px-4 py-3  shrink-0">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl flex items-center justify-center shadow">
          <img
            src="/Icons/Curate-logoq.png"
            alt="Company Logo"
            className="h-6 w-6 object-contain"
          />
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#ff1493] font-semibold">
         
           {GetHCPFullName(attendanceInfo?.HCA_Id)?` ${GetHCPFullName(attendanceInfo?.HCA_Id)}`:attendanceInfo.hcaName}
          </p>
          <h2 className="text-lg md:text-xl font-bold text-slate-800">
            Attendance Dashboard
          </h2>
          
       <p className="text-xs text-gray-400">
  {
    months.find(
      (impmonth) => impmonth.value === String(month).padStart(2, "0")
    )?.name
  }{" "}
  {year}
</p>
        </div>
      </div>

      <button
        onClick={() => setShowFullMonth(false)}
        className="p-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition"
      >
        <Minimize2 size={16} />
      </button>
    </div>

    <div className="flex-1 p-2 md:p-3">
      <div className="grid grid-cols-7 gap-2 h-full">
        {Array.from({ length: NumberOfDaysInMonth }, (_, i) => {
          const today = new Date().getDate();
       const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(
  i + 1
).padStart(2, "0")}`;

const formatDate = (value: any) => {
  if (!value) return "";

  if (typeof value === "string") {
    return value.split("T")[0];
  }

  return new Date(value).toISOString().split("T")[0];
};

const attendanceRecord =
  attendanceInfo?.TimeSheetAttendence?.find((item: any) => {
    const itemDate = formatDate(item?.dateKey || item?.AttendenceDate);
    return itemDate === dateKey;
  }) || null;



const clientName = attendanceRecord?.Client_Name ?? "";
const UpdatedUser = attendanceRecord?.UpdatedBy ?? "";
const AbsentReason = attendanceRecord?.Reason ?? "";



let AttendecStatus = "-";

if (attendanceRecord) {
  const hcp = attendanceRecord?.HCPAttendence;
  const admin = attendanceRecord?.AdminAttendece;

  if (hcp === true && admin === true) {
    AttendecStatus = "P";
  } else if (hcp === false && admin === false) {
    AttendecStatus = "A";
  } else if (hcp === true || admin === true) {
    AttendecStatus = "HP";
  }
}

const currentDate = new Date();
currentDate.setHours(0, 0, 0, 0);

const cellDate = new Date(
  Number(year),
  Number(month) - 1,
  i + 1
);
cellDate.setHours(0, 0, 0, 0);

const isFutureDate = cellDate > currentDate;





          return (
            <div
              key={i}
              className=" rounded-lg border border-gray-200 bg-white shadow-sm flex flex-col items-center justify-center p-1 "
            >
              <span className="text-[10px] font-semibold text-gray-500 uppercase">
                Day {i + 1} 
              </span>

              {AttendecStatus === "-" ? (
                <>
                  <div className=" rounded-full bg-gray-100 flex items-center justify-center mt-1">
                     <span
                className={`text-[8px] w-fit font-medium font-semibold px-2 py-1 rounded bg-gray-300 text-gray-500 border-gray-300`}
              >
             Not Marked
              </span>
                  </div>

                  <span className="text-[8px] text-gray-400 truncate max-w-[70px]">
                    {clientName}
                  </span>

               
                </>
              ) : (
                <>
                  <DayBadge status={AttendecStatus} />

                  {clientName && (
                    <span className="text-[8px] text-center leading-tight px-1 line-clamp-2">
                      {clientName}
                    </span>
                  )}

                {UpdatedUser && (
  <div className="relative group mt-1">
    <div className="p-[2px] rounded-full bg-gray-100 hover:bg-gray-200 cursor-pointer">
      <Info className="w-3 h-3 text-gray-500" />
    </div>

    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-gray-900 text-white text-[10px] px-2 py-2 rounded whitespace-nowrap z-50">
      <div>Marked by: {UpdatedUser}</div>

      {AbsentReason && AttendecStatus !== "P" && (
        <div className="mt-1 border-t border-gray-700 pt-1">
          Reason: {AbsentReason}
        </div>
      )}
    </div>
  </div>
)}

                
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  </div>
</div>
)}


{ClientAttendanceInfo && (
  <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-2 md:p-4">
    <div className="bg-white w-full sm:w-[90vw] md:w-[80vw] lg:w-[60vw] h-[85vh] sm:h-[82vh] md:h-[80vh] lg:h-[76vh] max-w-4xl rounded-xl shadow-xl overflow-hidden flex flex-col">

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl flex items-center justify-center shadow">
            <img
              src="/Icons/Curate-logoq.png"
              alt="Company Logo"
              className="h-6 w-6 object-contain"
            />
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#ff1493] font-semibold">
              {
                ClientAttendanceInfo?.clientName ||
                "Client Attendance"}
            </p>

            <h2 className="text-lg md:text-xl font-bold text-slate-800">
              Client Attendance Dashboard
            </h2>

            <p className="text-xs text-gray-400">
              {
                months.find(
                  (impmonth) =>
                    impmonth.value === String(month).padStart(2, "0")
                )?.name
              }{" "}
              {year}
            </p>
          </div>
        </div>

        <button
          onClick={() => {setClientAttendanceInfo(null);setShowRefundRequrstPopUp(true)}}
          className="p-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition"
        >
          <Minimize2 size={16} />
        </button>
      </div>

      {/* Calendar */}
      <div className="flex-1 p-2 md:p-3 min-h-0">
        <div className="grid grid-cols-7 gap-2 h-full">
          {Array.from(
            { length: NumberOfDaysInMonth },
            (_, i) => {

              const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(
                i + 1
              ).padStart(2, "0")}`;

              // Find Client Attendance
              const attendanceRecord =
                ClientAttendanceInfo?.ClientAttendance?.find(
                  (item: any) => {
                    const itemDate = String(
                      item?.dateKey ||
                      item?.AttendanceDate ||
                      ""
                    ).split("T")[0];

                    return itemDate === dateKey;
                  }
                ) || null;

              // Client Information
              const clientName =
                attendanceRecord?.
Client_Name
 ?? "";

              const UpdatedUser =
                attendanceRecord?.UpdatedBy ?? "";

              const attendanceAbsentReason =
                attendanceRecord?.Reason ?? "";

              // Attendance Status
              let AttendecStatus = "-";

              if (attendanceRecord) {
                const status = String(
                  attendanceRecord?.Status || ""
                ).trim().toLowerCase();

                if (status === "present") {
                  AttendecStatus = "P";
                } else if (status === "absent") {
                  AttendecStatus = "A";
                }
              }
     const today = new Date();
                  const currentDateObj = new Date(year, month - 1, i + 1);
                  const isFuture = currentDateObj > today;
              return (
                <div
                  key={dateKey}
                  className="rounded-lg border border-gray-200 bg-white shadow-sm flex flex-col items-center justify-center p-1"
                >
                  <span className="text-[10px] font-semibold text-gray-500 uppercase">
                    Day {i + 1}
                  </span>

                  {AttendecStatus === "-" ? (
                    <>
                      <div className="rounded-full bg-gray-100 flex items-center justify-center mt-1">
                        <span className="text-[8px] w-fit font-semibold px-2 py-1 rounded bg-gray-300 text-gray-500">
                          Not Marked
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <DayBadge status={AttendecStatus} />

                      {clientName && (
                        <span className="text-[8px] text-center leading-tight px-1 line-clamp-2">
                          {clientName}
                        </span>
                      )}

                      {UpdatedUser && (
                        <div className="relative group mt-1">
                          <div className="p-[2px] rounded-full bg-gray-100 hover:bg-gray-200 cursor-pointer">
                            <Info className="w-3 h-3 text-gray-500" />
                          </div>

                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-gray-900 text-white text-[10px] px-2 py-2 rounded whitespace-nowrap z-50">
                            <div>
                              Marked by: {UpdatedUser}
                            </div>

                            {attendanceAbsentReason &&
                              AttendecStatus !== "P" && (
                                <div className="mt-1 border-t border-gray-700 pt-1">
                                  Reason: {attendanceAbsentReason}
                                </div>
                              )}

                            <div className="mt-1">
                              Client: {clientName}
                            </div>
                            
                          </div>
                         <span
                    onClick={() => {
                          if (isFuture) return;
                          SetShowUpdateAttendece(true);
                          setEditDate(dateKey);
                          setStatus(attendanceRecord?.Status || "");
                          setAbsentReason(attendanceRecord?.Reason || "");
                          setAttenseceInformation(attendanceRecord)
                        }}
                        className={`text-[8px] px-2 py-[2px] rounded-full mt-1 cursor-pointer ${isFuture 
                            ? "bg-gray-100 text-gray-300 cursor-not-allowed"
                            : "bg-slate-700 text-white hover:bg-slate-800"
                          }`}
                      >
                        Edit
                      </span>
                         {ShowUpdateAttendece && (
                                      <div className="fixed inset-0 z-50 flex items-center justify-center ">
                                        <div className="w-full max-w-sm  bg-white shadow-md">
                                          <div className="flex items-center justify-between border-b px-2 py-3">
                                            <p className="text-base font-semibold text-gray-800">
                                              Edit Attendance{EditDate}
                                            </p>
                      
                                            <button
                                              onClick={() => SetShowUpdateAttendece(!ShowUpdateAttendece)}
                                              className="flex justify-end cursor-pointer rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-black"
                                            >
                                              <X size={14} />
                                            </button>
                                          </div>
                      
                                          <div className="px-5 py-4">
                                            <label className="mb-2 block text-sm font-medium text-gray-600">
                                              Attendance Status{EditDate}
                                            </label>
                      
                                            <select
                                              value={status}
                                              onChange={(e) => setStatus(e.target.value as any)}
                                              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                                            >
                                              <option value="">Choose Attendance</option>
                                              <option value="Present">Present</option>
                                              <option value="Half Day">Half Day</option>
                                              <option value="Absent">Absent</option>
                                            </select>
                                          </div>
                      
                                          {/* {(status === "Absent" || status === "Half Day") && (
                                            <div className="mt-3 px-5">
                                              <label className="mb-2 block text-sm font-medium text-gray-600">
                                                Enter Reason for {status}
                                              </label>
                      
                                              <input
                                                type="text"
                                                placeholder="Enter reason..."
                                                value={AbsentReason}
                                                onChange={(e) => setAbsentReason(e.target.value)}
                                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                                              />
                                            </div>
                                          )} */}
                      
                                          {/* {EditDate !== new Date().toISOString().split("T")[0] && (
                                    <div className="flex flex-col border-b px-5 py-3">
                                      <label className="text-xs font-semibold text-gray-800">
                                        Reason for Attendance Edit
                                      </label>
                      
                                      <input
                                        type="text"
                                        value={AttendeceEditReason}
                                        placeholder="Enter Here....."
                                        onChange={(e: any) => SetAttendeceEditReason(e.target.value)}
                                        className="mt-2 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                                      />
                                    </div>
                                  )} */}
                      
                                          <div>
                                            {ActionStatusMessage && (
                                              <p
                                                className={`mt-2 text-sm font-medium px-1 py-2 text-xs text-center rounded-lg ${ActionStatusMessage?.includes("success") ||
                                                    ActionStatusMessage?.includes("✅")
                                                    ? "text-green-700"
                                                    : "text-red-700"
                                                  }`}
                                              >
                                                {ActionStatusMessage}
                                              </p>
                                            )}
                      
                                            <div className="flex w-full justify-end gap-2 border-t px-5 py-3">
                                              <button
                                                onClick={() => SetShowUpdateAttendece(!ShowUpdateAttendece)}
                                                className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
                                              >
                                                Cancel
                                              </button>
                      
                                              <button
                                                className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-gray-800"
                                                onClick={EditAttendence }
                                              >
                                                Save
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                        </div>

                        
                      )}
                    </>
                  )}
                </div>
                
              );
            }
          )}
        </div>
      </div>
    </div>
  </div>
)}

      <div className="overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.08)] h-[65vh] flex flex-col">
        {showExtendPopup && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-2xl w-[360px] p-6 border border-gray-200">

              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-800 mb-4 text-center">
                  Extend Service
                </h2>

                <X size={15} className="mb-10 cursor-pointer" onClick={() => setshowExtendPopup(false)} />
              </div>


              <div className="mb-4">
                <label className="text-sm text-gray-600 mb-1 block">
                  Select Start Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSelectedDate(e.target.value)
                    if (!value) {
                      setShowWarning(false);
                      return;
                    }

                    const selected = new Date(value);
                    const today = new Date();

                    const isCurrentMonth =
                      selected.getMonth() === today.getMonth() &&
                      selected.getFullYear() === today.getFullYear();


                    setShowWarning(!isCurrentMonth);

                  }}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="mb-4">
                <label className="text-sm text-gray-600 mb-1 block">
                  Select End Date
                </label>
                <input
                  type="date"
                  value={selectedEndDate}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSelectedEndDate(e.target.value)
                    if (!value) {
                      setShowWarning(false);
                      return;
                    }

                    const selected = new Date(value);
                    const today = new Date();

                    const isCurrentMonth =
                      selected.getMonth() === today.getMonth() &&
                      selected.getFullYear() === today.getFullYear();


                    setShowWarning(!isCurrentMonth);

                  }}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              {showWarning && (
                <p className="text-xs text-center text-red-500 mt-1">
                  ⚠ Selected date Sholud be belongs to the current month
                </p>
              )}

              {lastDateOfMonth && (
                <div className="mb-4">
                  <label className="text-sm text-gray-600 mb-1 block">
                    Last Date of Service
                  </label>
                  <input
                    type="date"
                    value={lastDateOfMonth}
                    readOnly
                    className="w-full border rounded-lg px-3 py-2 text-sm bg-gray-100"
                  />
                </div>
              )}

              {serviceCharge && <div className="flex items-center">
                <p className="text-gray-700 text-sm">
                  <span className="font-medium">Current Charges:</span>


                </p>
                <div className="flex flex-col">  <span className="text-blue-600 text-xs font-semibold ml-1">
                  {serviceCharge}/day
                </span>
                  {(selectedDate && selectedEndDate) && <span className="text-blue-600 text-xs font-semibold ml-1">

                    {(getDaysBetween(selectedDate, selectedEndDate) *
                      rupeeToNumber(serviceCharge)
                    ).toFixed(2)}/M
                  </span>}
                </div>
              </div>}
              <div className="flex items-center gap-2 mb-3">
                <input
                  type="radio"
                  checked={updateServiceCharge}
                  onChange={(e) => { setServiceCharge(""), setUpdateServiceCharge(e.target.checked) }}
                  className="w-4 h-4 accent-green-600"
                />
                <span className="text-sm text-gray-700">
                  Update Service Charge
                </span>
              </div>


              {updateServiceCharge && (
                <div className="mb-4">
                  <input
                    type="number"
                    placeholder="Enter service charge"
                    value={serviceCharge}
                    onChange={(e) => setServiceCharge(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div className="border-t border-gray-200 my-4"></div>


              {selectedDate && !showWarning && <div className="flex justify-center gap-4">
                <button
                  onClick={() => setshowExtendPopup(false)}
                  className="px-5 py-2 rounded-full border border-gray-300 text-gray-600 hover:bg-gray-100"
                >
                  No
                </button>
                <button
                  onClick={ExtendTimeSheet}
                  className="px-5 py-2 rounded-full bg-green-600 text-white hover:bg-green-700"
                >
                  Yes
                </button>
              </div>}
              <p
                className={`text-[9px] mt-1 text-center ${ActionStatusMessage?.includes("TimeSheet Successfully Extended")
                    ? "text-green-600"
                    : "text-red-600 font-bold"
                  }`}
              >
                {ActionStatusMessage}
              </p>
            </div>
          </div>
        )}

            {<RefundPopup
                       isOpen={ShowRefundRequrstPopUp}
                       onClose={() => setShowRefundRequrstPopUp(false)}
                       data={selectedClient}
                       CompliteInfo={users}
             onSubmit={(A) => {
 

  const refundData = {
    ...A,
    TerminatedTimeSheet:
      attendanceInfo?.TimeSheetAttendence ||
      A?.TimeSheetAttendence ||
      [],
    Client_Id: A?.ClientId,
  };

  

  PostRefunRequest(refundData);
}}


                          showClientAttendance={(as)=>{
                           setClientAttendanceInfo(selectedClient),setShowRefundRequrstPopUp(false) ;
                          }}
                     />}
        <div className="flex-1 overflow-x-auto overflow-y-auto">
          <table className="min-w-max w-full text-left text-sm border-separate border-spacing-0">


            <thead className="sticky top-0 z-10 bg-gradient-to-r from-teal-600 to-emerald-500 text-white  text-[10px] font-semibold">




              <tr className="border-b border-gray-300">
                {["S.No", "Client","Patient","HCA", "Contact", "Location",  "Status","Refund","TimeSheet", "Reason", "Service Continue", ].map(
                  (head) => (
                    <th
                      key={head}
                      className="px-6 py-4  text-[11px] font-semibold tracking-wider  "
                    >
                      {head}
                    </th>
                  )
                )}
              </tr>
            </thead>
          
            <tbody className="bg-white divide-y divide-gray-200">
              {FilterValues.map((placement, idx) => (
                <tr
                  key={idx}
                  className="bg-white divide-y divide-gray-200"
                >
                  <td className="px-6 py-4 font-semibold text-gray-900">
                    {idx + 1}
                  </td>

               
                  {/* CLIENT */}
                  <td className="px-6 py-4 font-semibold text-gray-900">
                    {placement.clientName || "Not Provided"}
                  </td>
                    <td className="px-6 py-4 font-semibold text-gray-900">
                  {GetPatientName(placement.ClientId)?.patientName || "Not Provided"}
                  </td>
  <td className="px-6 py-4">
                    <div className="relative inline-block group">

                      <span className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium border border-gray-200 hover:shadow-lg transition group-hover:bg-indigo-100 cursor-pointer">

                        {/* Icon */}
                        <img
                          className="h-5 w-5 transition-all duration-300 group-hover:scale-110"
                          src={
                            AssignSuitableIcon(
                              GetHCPGender(placement.HCA_Id),
                              GetHCPType(placement.HCA_Id)
                            ).image
                          }
                        />

                        {GetHCPFullName(placement.HCA_Id)}
                      </span>


                      <div
                        className="absolute left-1/2 -translate-x-1/2 -top-12 z-50
                 opacity-0 group-hover:opacity-100
                 translate-y-2 group-hover:translate-y-0
                 transition-all duration-300 ease-out
                 bg-gradient-to-br from-[#00A9A5] to-[#005f61]
                 text-white text-xs font-medium
                 px-3 py-2 rounded-xl shadow-xl
                 whitespace-nowrap pointer-events-none"
                      >
                        {
                          AssignSuitableIcon(
                            GetHCPGender(placement.HCA_Id),
                            GetHCPType(placement.HCA_Id)
                          ).caseType
                        }
                      </div>

                    </div>
                  </td>
                  {/* CONTACT */}
                  <td className="px-6 py-4 text-gray-700">
                    {placement.contact || "Not Provided"}
                  </td>

                  {/* LOCATION */}
                  <td className="px-6 py-4 text-gray-600 max-w-xs truncate">
                    {placement.location || "UnFilled"}
                  </td>

                
                


                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold shadow-sm ${placement.status === "Active"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                    >
                      {placement.status}
                    </span>
                  </td>
                               <td className="px-3 py-3 text-center break-words relative">



                          <img src="Icons/RiseRefund.png" onClick={() => { setShowRefundRequrstPopUp(true), setselectedClient(placement) }} className="h-9" />

                        </td>
                  <td className="px-6 py-4 text-center">
                    <button
                        onClick={()=>{setAttendenceInfo(placement),setShowFullMonth(true) ;}}
                 className="
      px-3 py-1.5
      text-sm font-medium
      text-white
      border border-blue-600/60
      rounded-md
      cursor-pointer
      bg-teal-800
      hover:bg-blue-600/10
      hover:border-blue-600
      hover:text-gray-800
      transition
      duration-200
    "
                    >
                      View
                    </button>
                  </td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => {
                        setPopupInfo(GetReplacementMessage(placement.ClientId))
                        setShowPopup(true);

                      }}
                      className="
      px-3 py-1.5
      text-sm font-medium
      text-blue-600
      border border-blue-600/60
      rounded-md
      cursor-pointer
      bg-transparent
      hover:bg-blue-600/10
      hover:border-blue-600
      transition
      duration-200
    "
                    >
                      Show
                    </button>
                  </td>

                  <td className="px-3 py-2">
                    <button
                      className=" ml-8
      px-3 py-1.5
      text-sm font-medium
      text-blue-600
      border border-blue-600/60
      rounded-md
      cursor-pointer
      bg-transparent
      hover:bg-blue-600/10
      hover:border-blue-600
      transition
      duration-200
    "
                      onClick={() => {
                        SetActionStatusMessage("");

                        UpdatePopup(placement);
                        setServiceCharge(rupeeToNumber(placement.ServiceCharge).toFixed(2));
                        setSelectedDate("");
                        setSelectedEndDate("");
                        setShowWarning(false);
                        SetActionStatusMessage("");
                      }}
                    >
                      <ChevronsRight size={22} className="text-teal-600" />
                    </button>
                  </td>
                 
                  
                </tr>
              ))}

              {placements.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-gray-400 italic"
                  >
                    No termination records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {showPopup && (
            <div
              className="
      fixed top-24 right-6 z-50
      w-[400px] max-w-[94%]
      animate-[slideInRight_0.25s_ease-out]
    "
            >
              <div
                className="
        rounded-2xl bg-white
        border border-gray-200
        shadow-xl
        overflow-hidden
      "
              >

                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                  <h4 className="text-sm font-semibold text-gray-900">
                    Information
                  </h4>

                  <button
                    className="text-gray-400 cursor-pointer hover:text-gray-700 transition"
                    onClick={() => setShowPopup(false)}
                  >
                    ✕
                  </button>
                </div>

                <div className="px-5 py-4">
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {popupInfo}
                  </p>
                </div>


                <div className="px-5 py-3 bg-gray-50 flex justify-end">
                  <button
                    className="
            px-4 py-1.5 text-sm font-medium
            rounded-md
            bg-gray-900 text-white
            hover:bg-black
            transition cursor-pointer
          "
                    onClick={() => setShowPopup(false)}
                  >
                    Okay
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

    </div>
  );
};
function DayBadge({ status }: { status: any }) {
 
  const Wrapper = ({ children }: any) => (
    <div className="flex items-center justify-center w-full">
      {children}
    </div>
  );

  if (status === "P"||status === "Present") {
    return (
      <Wrapper>
        <span className="inline-flex items-center justify-center w-8 h-8 text-xs font-semibold rounded-full border-2 text-emerald-600 bg-white shadow-sm">
       P
        </span>
      </Wrapper>
    );
  }

  if (status === "HP"||status === "Half Day") {
    return (
      <Wrapper>
        <div className="relative w-8 h-8 rounded-full border-2 border-emerald-500 overflow-hidden shadow-sm flex items-center justify-center text-[10px] font-semibold text-emerald-600">
          <div className="absolute left-0 top-0 w-1/2 h-full bg-emerald-500" />
          <span className="relative z-10">HP</span>
        </div>
      </Wrapper>
    );
  }

  if (status === "A"||status === "Absent") {
    return (
      <Wrapper>
        <span className="inline-flex items-center justify-center w-8 h-8 text-xs font-semibold rounded-full border-2 border-rose-600 text-rose-600 bg-white shadow-sm">
          {status}
        </span>
      </Wrapper>
    );
  }

  if (status === "NA") {
    return (
      <Wrapper>
        <span className="inline-flex items-center justify-center w-8 h-8 text-xs font-semibold rounded-full border-2 border-gray-500 text-gray-600 bg-white shadow-sm">
          {status}
        </span>
      </Wrapper>
    );
  }

  return (
    <Wrapper>
      <span className="inline-flex items-center justify-center w-8 h-8 text-xs font-semibold rounded-full border border-gray-400 text-gray-500 bg-white shadow-sm">
        {status}
      </span>
    </Wrapper>
  );
}
export default TerminationTable;
