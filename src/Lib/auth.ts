import { url } from "inspector";
import { decrypt, hashValue } from "./Actions";
import clientPromise from "./db";

export const SignInRessult = async (SignInfor: {
  Name: string;
  Password: string;
}) => {
  try {


    console.time("DB_CONNECTION");
    const cluster = await clientPromise;
    console.timeEnd("DB_CONNECTION");

    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    console.time("HASH_EMAIL");
    const emailHash = hashValue(SignInfor.Name);
    console.timeEnd("HASH_EMAIL");

    console.time("HASH_PASSWORD");
    const passwordHash = hashValue(SignInfor.Password);
    console.timeEnd("HASH_PASSWORD");

    console.time("MONGO_FIND");
    const user: any = await collection.findOne(
      {
        emailHash,
        Password: passwordHash,
      },
      {
        projection: {
          userId: 1,
          Email: 1,
          EmailVerification: 1,
        },
      }
    );
    console.timeEnd("MONGO_FIND");

    if (!user) {
      console.timeEnd("LOGIN_TOTAL");

      return {
        success: false,
        message: "Invalid Email or Password",
      };
    }

    console.time("EMAIL_VERIFICATION_CHECK");

    if (!user.EmailVerification) {
      console.timeEnd("EMAIL_VERIFICATION_CHECK");
      console.timeEnd("LOGIN_TOTAL");

      return {
        success: false,
        message: "Verify your Email To Login",
      };
    }

    console.timeEnd("EMAIL_VERIFICATION_CHECK");

    console.time("DECRYPT_EMAIL");
    const email = user.Email ? decrypt(user.Email) : "";
    console.timeEnd("DECRYPT_EMAIL");

    console.timeEnd("LOGIN_TOTAL");

    return {
      success: true,
      userId: user.userId,
      email,
    };
  } catch (err) {
    console.error("SignIn Error:", err);
    console.timeEnd("LOGIN_TOTAL");

    return {
      success: false,
      message: "Something went wrong",
    };
  }
};;

export const GetInvoiceInfo=async()=>{
  try{
const cluster=await clientPromise
const db=cluster.db("CurateInformation")
const collection=db.collection("Invoices")
const TimeSheetInfoData=await collection.find().toArray()

const safeUsers = TimeSheetInfoData.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));
return safeUsers
  }catch(e){

  }
}
export const GetDeploymentInfo = async (projection?: any) => {
  try {
    const cluster = await clientPromise;

    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    console.time("FIRST_RECORD");

    const first = await collection.findOne(
      {},
      { projection }
    );

    console.timeEnd("FIRST_RECORD");

    console.time("Mongo Query");

    const TimeSheetInfoData = await collection.find(
      {},
      { projection }
    ).toArray();

    console.timeEnd("Mongo Query");

    

    return TimeSheetInfoData.map((item: any) => ({
      ...item,
      _id: item._id?.toString(),
    }));
  } catch (e) {
    console.error("GetDeploymentInfo Error:", e);
    return [];
  }
};

export const GetRegidterdUsersforTimeSheet = async () => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");

    const RegistrationResult = await Collection
      .find(
        {},
        {
          projection: {
            _id: 1,
            userId: 1,
            PreviewUserType: 1,
          },
        }
      )
      .toArray();

    return RegistrationResult.map((user: any) => ({
      _id: user._id?.toString() ?? null,
      userId: user.userId,
      PreviewUserType: user.PreviewUserType,
    }));
  } catch (err: any) {
    console.error("Error in GetRegidterdUsers:", err);
    return [];
  }
};
export const HCPRevew = async (
  Userid: string,
  Review: Record<string, any>
): Promise<{ success: boolean; message: string }> => {
  try {
    // Validation
    if (!Userid?.trim()) {
      return {
        success: false,
        message: "Invalid User ID.",
      };
    }

    if (!Review || typeof Review !== "object" || Array.isArray(Review)) {
      return {
        success: false,
        message: "Invalid review data.",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");

    const result = await collection.updateOne(
      {
        "HCAComplitInformation.UserId": Userid,
      },
      {
        $push: {
          "HCAComplitInformation.Reviews": Review,
        }as any,
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "User not found.",
      };
    }

    if (result.modifiedCount === 0) {
      return {
        success: false,
        message: "Review could not be added.",
      };
    }

    return {
      success: true,
      message: "Review posted successfully.",
    };
  } catch (error: any) {
    console.error("HCPReview Error:", error);

    return {
      success: false,
      message: error?.message || "Internal server error.",
    };
  }
};
export const GetUsersFullInfoforTimeSheet = async () => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("CompliteRegistrationInformation");

    const RegistrationResult = await Collection
      .find(
        {},
        {
          projection: {
            _id: 1,
            "HCAComplitInformation.UserId": 1,
            "HCAComplitInformation.Gender": 1,
          },
        }
      )
      .toArray();

    return RegistrationResult.map((user: any) => ({
      _id: user._id?.toString() ?? null,
      HCAComplitInformation: {
        UserId: user?.HCAComplitInformation?.UserId || "",
        Gender: user?.HCAComplitInformation?.Gender || "",
      },
    }));
  } catch (err: any) {
    console.error("Error fetching users:", err);
    return [];
  }
};

let applicationCache: any = null;
let applicationCacheTime = 0;

export const GetApplicationData = async () => {


  const now = Date.now();

  if (
    applicationCache &&
    now - applicationCacheTime < 30 * 60 * 1000
  ) {
  
    console.timeEnd("TOTAL_GetApplicationData");
    return applicationCache;
  }

 

  console.time("GetDeploymentInfo");
  const deploymentPromise = GetDeploymentInfo({
    invoice: 1,
    StartDate: 1,
    EndDate: 1,
    Status: 1,
    Address: 1,
    ClientContact: 1,
    ClientName: 1,
    ClientId: 1,
    patientName: 1,
    referralName: 1,
    HCAId: 1,
    HCAName: 1,
    HCAContact: 1,
    hcpSource: 1,
    provider: 1,
    payTerms: 1,
    cTotal: 1,
    cPay: 1,
    hcpTotal: 1,
    hcpPay: 1,
    Attendance: 1,
    CareTakerPrice: 1,
    Month: 1,
    Replacement: 1,
    ClientAttendance:1
  }).finally(() => {
    console.timeEnd("GetDeploymentInfo");
  });

  console.time("GetRegidterdUsersforTimeSheet");
  const registeredPromise =
    GetRegidterdUsersforTimeSheet().finally(() => {
      console.timeEnd("GetRegidterdUsersforTimeSheet");
    });

  console.time("GetUsersFullInfoforTimeSheet");
  const usersPromise =
    GetUsersFullInfoforTimeSheet().finally(() => {
      console.timeEnd("GetUsersFullInfoforTimeSheet");
    });

  console.time("Promise.all");

  const [
    deploymentInfo,
    registeredUsers,
    usersFullInfo,
  ] = await Promise.all([
    deploymentPromise,
    registeredPromise,
    usersPromise,
  ]);

  console.timeEnd("Promise.all");

 

 

  applicationCache = {
    deploymentInfo,
    registeredUsers,
    usersFullInfo,
  };

  applicationCacheTime = Date.now();

  console.timeEnd("TOTAL_GetApplicationData");

  return applicationCache;
};




type OTPVerificationRecord = {
  verified: boolean;
  VerifiedBy: string;
  VerifiedAt: string;
};

type FreezeInformationPayload = {
  Reason: string;
  OtherReason: string;
  FreezeStartDate: string;
  FreezeStartTime: string;
  FreezeEndDate: string;
  FreezeEndTime: string;
  ExpectedFreezeDays: number;
  AdditionalNotes: string;
  UpdatedCareTakerStatus: string;
  CheckRequestedByClient: "Yes" | "No" | "";
  ClientConcern: "Yes" | "No" | "";
  ClientConcernNote: string;
  OTPVerification: {
    CLIENT: OTPVerificationRecord;
    HCA: OTPVerificationRecord;
    ADMIN: OTPVerificationRecord;
  };
};

export const UpdateDeploymentStatus = async (
  userId: string,
  HCPId: string,
  MonthValue: string,
  ImpValue: string,
  FreezeInformation?: FreezeInformationPayload
) => {
  console.time("UpdateDeploymentStatus");

  try {
    if (!userId || !HCPId || !MonthValue || !ImpValue) {
      return {
        success: false,
        message: "Required deployment information is missing.",
      };
    }

    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("Deployment");

    const updateFields: Record<string, any> = {
      Status: ImpValue,
    };

    if (FreezeInformation) {
      const {
        Reason,
        OtherReason,
        FreezeStartDate,
        FreezeStartTime,
        FreezeEndDate,
        FreezeEndTime,
        ExpectedFreezeDays,
        AdditionalNotes,
        UpdatedCareTakerStatus,
        CheckRequestedByClient,
        ClientConcern,
        ClientConcernNote,
        OTPVerification,
      } = FreezeInformation;

      if (!Reason?.trim()) {
        return {
          success: false,
          message: "Please select a freeze reason.",
        };
      }

      if (
        Reason === "Other" &&
        !OtherReason?.trim()
      ) {
        return {
          success: false,
          message: "Please specify the freeze reason.",
        };
      }

      if (
        !FreezeStartDate ||
        !FreezeStartTime ||
        !FreezeEndDate ||
        !FreezeEndTime
      ) {
        return {
          success: false,
          message: "Please complete the freeze dates and times.",
        };
      }

      const start = new Date(
        `${FreezeStartDate}T${FreezeStartTime}`
      );

      const end = new Date(
        `${FreezeEndDate}T${FreezeEndTime}`
      );

      if (
        !Number.isFinite(start.getTime()) ||
        !Number.isFinite(end.getTime()) ||
        end <= start
      ) {
        return {
          success: false,
          message: "Freeze end date must be after start date.",
        };
      }

      if (
        !Number.isFinite(ExpectedFreezeDays) ||
        ExpectedFreezeDays < 1
      ) {
        return {
          success: false,
          message: "Invalid expected freeze days.",
        };
      }

      if (
        !["Available", "Sick", "Leave", "Bench", "Terminated"]
          .includes(UpdatedCareTakerStatus)
      ) {
        return {
          success: false,
          message: "Please select a valid HCP status.",
        };
      }

      // IMPORTANT:
      // OTP verification must be confirmed by trusted
      // server-side verification records before this update.
      // Never trust OTPVerification.verified from the browser.
      //
      // The following condition is valid only after the
      // server has established the verification records.

      updateFields.FreezeInformation = {
        Reason: Reason.trim(),
        OtherReason:
          Reason === "Other" ? OtherReason.trim() : "",

        FreezeStartDate,
        FreezeStartTime,
        FreezeEndDate,
        FreezeEndTime,
        ExpectedFreezeDays,

        AdditionalNotes: AdditionalNotes?.trim() || "",
        UpdatedCareTakerStatus,

        CheckRequestedByClient,
        ClientConcern,
        ClientConcernNote:
          ClientConcern === "Yes"
            ? ClientConcernNote?.trim() || ""
            : "",

        OTPVerification: {
          CLIENT: OTPVerification.CLIENT,
          HCA: OTPVerification.HCA,
          ADMIN: OTPVerification.ADMIN,
        },

        UpdatedAt: new Date(),
      };
    }

    const result = await collection.updateOne(
      {
        ClientId: userId,
        HCAId: HCPId,
        Month: MonthValue,
      },
      {
        $set: updateFields,
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "No matching deployment document found.",
      };
    }

    return {
      success: true,
      message: "Deployment status updated successfully.",
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    };
  } catch (error) {
    console.error("UpdateDeploymentStatus Error:", error);

    return {
      success: false,
      message: "Failed to update deployment information.",
    };
  } finally {
    console.timeEnd("UpdateDeploymentStatus");
  }
};
let cache: any = null;
let lastFetchTime = 0;

export const GetAllUsersData = async () => {
  try {
    const now = Date.now();

    // ✅ Simple cache (30 sec)
    if (cache && now - lastFetchTime < 30 * 60 * 1000) {
      return cache;
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const registrationCollection = db.collection("Registration");
    const fullInfoCollection = db.collection("CompliteRegistrationInformation");
    const deploymentCollection = db.collection("Deployment");
    const replacementCollection = db.collection("Replacement");
    const terminationCollection = db.collection("Termination");
    const PayableCollection = db.collection("PayableINPaymentPage");

    // ✅ Faster decrypt helper (no Object.entries)
    const safeDecrypt = (value: any) => {
      try {
        if (
          value &&
          typeof value === "object" &&
          value.iv &&
          value.content
        ) {
          return decrypt(value);
        }
        return value;
      } catch {
        return value;
      }
    };

    const decryptFields = (obj: any) => {
      for (const key in obj) {
        const value = obj[key];
        if (
          value &&
          typeof value === "object" &&
          value.iv &&
          value.content
        ) {
          try {
            obj[key] = decrypt(value);
          } catch {}
        }
      }
      return obj;
    };

    // ✅ Fetch all collections in parallel (same as before)
    const [
      registrationResult,
      fullInfoResult,
      deploymentResult,
      replacementResult,
      terminationResult,
      PayableData
    ] = await Promise.all([
      registrationCollection.find().toArray(),
      fullInfoCollection.find().toArray(),
      deploymentCollection.find().toArray(),
      replacementCollection.find().toArray(),
      terminationCollection.find().toArray(),
      PayableCollection.find().toArray(),
    ]);

    // ✅ Process in parallel (FASTER)
    const registeredUsersPromise = Promise.resolve(
      registrationResult.map((user: any) => {
        const decryptedUser = decryptFields({ ...user });
        return {
          ...decryptedUser,
          _id: user._id?.toString() ?? null,
        };
      })
    );

    const usersFullInfoPromise = Promise.resolve(
      fullInfoResult.map((user: any) => {
        const info: any = user.HCAComplitInformation || {};

        return {
          ...user,
          _id: user._id.toString(),
          HCAComplitInformation: {
            ...info,
            HCPFirstName: safeDecrypt(info["First Name"]),
            HCPContactNumber: safeDecrypt(info["Mobile Number"]),
            HCPEmail: safeDecrypt(info["EmailId"]),
            HCPSurName: safeDecrypt(info["Surname"]),
            HCPAdharNumber: safeDecrypt(info["Aadhar Card No"]),
            "Phone No 1": safeDecrypt(info["Phone No 1"]),
            "Phone No 2": safeDecrypt(info["Phone No 2"]),
            "Email Id": safeDecrypt(info["Email Id"]),
            "Client Aadhar No": safeDecrypt(info["Client Aadhar No"]),
            "Patient Aadhar Number": safeDecrypt(
              info["Patient Aadhar Number"]
            ),
            "Alternative Client Contact": safeDecrypt(
              info["Alternative Client Contact"]
            ),
          },
        };
      })
    );

    const mapIds = (data: any[]) =>
      data.map((item) => ({
        ...item,
        _id: item._id.toString(),
      }));

    const [
      registeredUsers,
      usersFullInfo,
      placementInfo,
      replacementInfo,
      terminationInfo,
      ExportedPayableData
    ] = await Promise.all([
      registeredUsersPromise,
      usersFullInfoPromise,
      Promise.resolve(mapIds(deploymentResult)),
      Promise.resolve(mapIds(replacementResult)),
      Promise.resolve(mapIds(terminationResult)),
      Promise.resolve(mapIds(PayableData))
    ]);

    const result = {
      RegisterdUsers: registeredUsers,
      usersResult: usersFullInfo,
      placementInfo,
      replacementInfo,
      terminationInfo,
      ExportedPayableData
    };

    // ✅ Save cache
    cache = result;
    lastFetchTime = now;

    return result;
  } catch (err) {
    console.error("Error fetching all data:", err);
    return {
      RegisterdUsers: [],
      usersResult: [],
      placementInfo: [],
      replacementInfo: [],
      terminationInfo: [],
    };
  }
};
export const GetPayableData = async (ImpMonth:any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const PayableCollection = db.collection("PayableINPaymentPage");

    const PayableData = await PayableCollection.find({
      Month:ImpMonth
    }).toArray();

    const ExportedPayableData = PayableData.map((item: any) => ({
      ...item,
      _id: item._id.toString(),
    }));

    return {
      ExportedPayableData,
    };
  } catch (err) {
    console.error("Error fetching payable data:", err);

    return {
      ExportedPayableData: [],
    };
  }
};
export const GetReplasmentandTerminationData = async () => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const replacementCollection = db.collection("Replacement");
    const terminationCollection = db.collection("Termination");

    const [replacementResult, terminationResult] = await Promise.all([
      replacementCollection.find({}).toArray(),
      terminationCollection.find({}).toArray(),
    ]);

    const mapIds = (data: any[] = []) =>
      data.map((item) => ({
        ...item,
        _id: item?._id?.toString?.() ?? "",
      }));

    return {
      replacementInfo: mapIds(replacementResult),
      terminationInfo: mapIds(terminationResult),
    };
  } catch (error) {
    console.error("GetReplasmentandTerminationData Error:", error);

    return {
      replacementInfo: [],
      terminationInfo: [],
    };
  }
};

export const UpdateRefundAmount = async (
  Client_Id: string,
  ServiceStartDate: any,
  RefundAmount: number,
  RefundDate: any,
  RefundDays: any,
  HCAAttendece: any,
  HCAId: any
) => {
  try {
    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("Invoices");

    const filter = {
      ClienId: Client_Id,
      $or: [
        { HCA_Id: HCAId },
        { HCAId: HCAId },
      ],
      SeriviceStartDate: ServiceStartDate,
    };

    // Check whether refund is already processed
    const existingInvoice = await collection.findOne(filter, {
      projection: {
        RefundAmount: 1,
        RefundDate: 1,
      },
    });

    if (!existingInvoice) {
      return {
        success: false,
        message: "No matching invoice found.",
      };
    }

    if (Number(existingInvoice.RefundAmount) > 0) {
      return {
        success: false,
        alreadyRefunded: true,
        message: `Warning: Refund of ₹${existingInvoice.RefundAmount} was already processed on ${existingInvoice.RefundDate}.`,
      };
    }

    // Update refund details
    const result = await collection.updateOne(
      filter,
      {
        $set: {
          RefundAmount,
          RefundDate,
          RefundDays,
          HACAttendeceforRefund: HCAAttendece,
          HCAId,
        },
      }
    );

    if (result.modifiedCount === 0) {
      return {
        success: false,
        message: "Refund details were not updated.",
      };
    }

    return {
      success: true,
      message: "Refund amount updated successfully.",
    };

  } catch (error) {
    console.error("UpdateRefundAmount Error:", error);

    return {
      success: false,
      message: "Failed to update refund amount.",
    };
  }
};
export const UpdateRefundAmountFromPendingRefund = async (
  Client_Id: string,
  ServiceStartDate: any,
  RefundAmount: number,
  RefundDate: any,
  RefundDays: any,
  HCAAttendece: any,
  HCAId: any
) => {
  try {
    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("Invoices");

    const filter = {
      ClienId: Client_Id,
      $or: [
        { HCA_Id: HCAId },
        { HCAId: HCAId },
      ],
      SeriviceStartDate: ServiceStartDate,
    };

    // Check whether refund is already processed
 

    // Update refund details
    const result = await collection.updateOne(
      filter,
      {
        $set: {
          RefundAmount,
       
          RefundDays,
       
        },
      }
    );

    if (result.modifiedCount === 0) {
      return {
        success: false,
        message: "Refund details were not updated.",
      };
    }

    return {
      success: true,
      message: "Refund amount updated successfully.",
    };

  } catch (error) {
    console.error("UpdateRefundAmount Error:", error);

    return {
      success: false,
      message: "Failed to update refund amount.",
    };
  }
};



const safeDecrypt = (value: any) => {
  try {
    if (
      value &&
      typeof value === "object" &&
      "iv" in value &&
      "content" in value
    ) {
      return decrypt(value);
    }
    return value;
  } catch (err) {
    console.warn("Decryption failed:", err);
    return value;
  }
};

export const ClearProfileCache = (
  userId: string
) => {
  delete profileCache[userId];
};

export const ClearDashboardCache = (
  types: (
    | "registeredUsers"
    | "fullInfo"
    | "deployment"
  )[]
) => {
  types.forEach((type) => {
    switch (type) {
      case "registeredUsers":
        delete globalDashboardCache.registeredUsers;
        delete globalDashboardCache.registeredUsersTime;
        break;

      case "fullInfo":
        delete globalDashboardCache.fullInfo;
        delete globalDashboardCache.fullInfoTime;
        break;

     case "deployment":
  globalDashboardCache.deployment = {};
  break;
    }
  });
};
export const globalDashboardCache: {
  registeredUsers?: any[];
  registeredUsersTime?: number;

  fullInfo?: any[];
  fullInfoTime?: number;

  deployment: Record<
    string,
    {
      data: any[];
      time: number;
    }
  >;
} = {
  deployment: {},
};
const dashboardResponseCache = new Map<
  string,
  {
    timestamp: number;
    data: {
      profile: any;
      registeredUsers: any[];
      fullInfo: any[];
      deployedLength: any[];
    };
  }
>();
export const profileCache: Record<
  string,
  {
    profile?: any;
    profileTime?: number;
  }
> = {};
// export const GetDashboardData = async (userId: string, Month: string) => {
//   try {
//     if (!userId) {
//       return {
//         success: false,
//         message: "UserId is required",
//         data: null,
//       };
//     }

//     const CACHE_TIME = 1 * 60 * 1000;
//     const now = Date.now();

   
//     const cluster = await clientPromise;
//     const db = cluster.db("CurateInformation");

//     const Users = db.collection("Registration");
//     const UsersFullInfo = db.collection(
//       "CompliteRegistrationInformation"
//     );
//     const Deployment = db.collection("Deployment");

//     if (!profileCache[userId]) {
//       profileCache[userId] = {};
//     }

//     const userProfileCache = profileCache[userId];

//     const needsProfile =
//       !userProfileCache.profile ||
//       now - (userProfileCache.profileTime || 0) >
//         CACHE_TIME;

//     const needsUsers =
//       !globalDashboardCache.registeredUsers ||
//       now -
//         (globalDashboardCache.registeredUsersTime ||
//           0) >
//         CACHE_TIME;

//     const needsFullInfo =
//       !globalDashboardCache.fullInfo ||
//       now -
//         (globalDashboardCache.fullInfoTime || 0) >
//         CACHE_TIME;

//   const deploymentCache =
//   globalDashboardCache.deployment[Month];

// const needsDeployment =
//   !deploymentCache ||
//   now - deploymentCache.time > CACHE_TIME;

//     const [
//       profileRaw,
//       registeredUsersRaw,
//       fullInfoRaw,
//       deploymentRaw,
//     ] = await Promise.all([
//       needsProfile
//         ? Users.findOne(
//             { userId },
//             {
//               projection: {
//                 _id: 0,
//                 userId: 1,
//                 FirstName: 1,
//                 Email: 1,
//               },
//             }
//           )
//         : Promise.resolve(null),

//     needsUsers
//   ? Users.find(
//       {},
//       {
//         projection: {
//           _id: 1,
//           userId: 1,
//           userType: 1,
//           Surname: 1,
//           FirstName: 1,
//           LastName: 1,
//           patientName: 1,
//           AadharNumber: 1,
//           Age: 1,
//           Location: 1,
//           ServiceArea: 1,
//           ServiceState: 1,
//           Email: 1,
//           ContactNumber: 1,
//           // VerificationStatus: 1,
//           FinelVerification: 1,
//           // EmailVerification: 1,
//           AddressLine1:1,
//           AddressLine2:1,
//           ClientStatus: 1,
//           Status: 1,
//           CurrentStatus: 1,
//           Source: 1,
//           NewLead: 1,
//           ClientPriority: 1,
//           LeadDate: 1,
//           PreviewUserType: 1,
//           PDRStatus: 1,
//           Type: 1,
//           Team: 1,
//           StatusHistory: 1,
//         },
//       }
//     ).toArray()
//   : Promise.resolve(null),
//       needsFullInfo
//   ? UsersFullInfo.find(
//       {},
//       {
//       projection: {
//   _id: 0,

//   "HCAComplitInformation.UserId": 1,
//   "HCAComplitInformation.First Name": 1,
//   "HCAComplitInformation.LastName": 1,
//   "HCAComplitInformation.HCPAdharNumber": 1,
//    "HCAComplitInformation.Date of Birth": 1,
//   "HCAComplitInformation.Age": 1,
//   "HCAComplitInformation.userType": 1,
//   "HCAComplitInformation.Permanent Address": 1,
//   "HCAComplitInformation.HCPEmail": 1,
//   "HCAComplitInformation.Mobile Number": 1,
//   "HCAComplitInformation.CurrentStatus": 1,
//   "HCAComplitInformation.VerificationStatus": 1,
//   "HCAComplitInformation.FinelVerification": 1,
//   "HCAComplitInformation.EmailVerification": 1,
//   "HCAComplitInformation.ClientStatus": 1,
//   "HCAComplitInformation.Status": 1,
//   "HCAComplitInformation.provider": 1,
//   "HCAComplitInformation.payTerms": 1,
//   "HCAComplitInformation.PaymentforStaff": 1,
//    "HCAComplitInformation.Current Address": 1,
//    "HCAComplitInformation.Experience": 1,
//    "HCAComplitInformation.MonthlyExpenses": 1,
 


//   // Already present in your projection
//   "HCAComplitInformation.ApprovedBy": 1,
//   "HCAComplitInformation.Gender": 1,
//   "HCAComplitInformation.Surname": 1,
//   "HCAComplitInformation.PermanentState": 1,
//    "HCAComplitInformation.Aadhar Card No": 1,
 
// }
//       }
//     ).toArray()
//   : Promise.resolve(null),

//      needsDeployment
//   ? Deployment.find(
//       { Month },
//       {
//         projection: {
//           _id: 0,
//         },
//       }
//     ).toArray()
//   : Promise.resolve(
//       deploymentCache.data
//     ),
//     ]);

//     if (needsProfile) {
//       userProfileCache.profile =
//         profileRaw &&
//         Object.fromEntries(
//           Object.entries(profileRaw).map(
//             ([key, value]) => [
//               key,
//               safeDecrypt(value),
//             ]
//           )
//         );

//       userProfileCache.profileTime = now;
//     }

//     if (needsUsers && registeredUsersRaw) {
//       globalDashboardCache.registeredUsers =
//         registeredUsersRaw.map((user: any) => {
//           const decryptedUser: any = {
//             ...user,
//             _id: user._id?.toString() ?? null,
//           };

//           for (const [
//             key,
//             value,
//           ] of Object.entries(user)) {
//             if (
//               value &&
//               typeof value === "object" &&
//               "iv" in value &&
//               "content" in value
//             ) {
//               try {
//                 decryptedUser[key] = decrypt(
//                   value as {
//                     iv: string;
//                     content: string;
//                   }
//                 );
//               } catch {
//                 decryptedUser[key] = value;
//               }
//             }
//           }

//           return decryptedUser;
//         });

//       globalDashboardCache.registeredUsersTime =
//         now;
//     }

//     if (needsFullInfo && fullInfoRaw) {
//       globalDashboardCache.fullInfo =
//         fullInfoRaw.map((user: any) => {
//           const info =
//             user.HCAComplitInformation || {};
// ;
// return {
//   ...user,
//   HCAComplitInformation: {
//     UserId: info.UserId,

//     HCPFirstName: safeDecrypt(info["First Name"]),
//     HCPSurName: safeDecrypt(info.Surname),

//     LastName: info.LastName,
//     HCPAdharNumber: safeDecrypt(info["Aadhar Card No"]),
//     DateOfBirth: info["Date of Birth"],
//     Age: safeDecrypt(info.Age),
//     userType: info.userType,

//     PermanentAddress: safeDecrypt(info["Permanent Address"]),
//     HCPEmail: safeDecrypt(info.HCPEmail),
//     HCPContactNumber: safeDecrypt(info["Mobile Number"]),
// MonthlyExpenses: info.MonthlyExpenses,
//     CurrentStatus: info.CurrentStatus||"Leave",
//     CurrentAddress: info["Current Address"],
//     VerificationStatus: info.VerificationStatus,
//     FinelVerification: info.FinelVerification,
//     EmailVerification: info.EmailVerification,
//     ClientStatus: info.ClientStatus,
//     Status: info.Status,
//     Experience: info.Experience,

//     Provider: info.provider,
//     PayTerms: info.payTerms,
//     PaymentforStaff: info.PaymentforStaff,
//     ApprovedBy: info.ApprovedBy,

//     Gender: info.Gender,
//     PermanentState: info.PermanentState,
//   },
// };
//         });

//       globalDashboardCache.fullInfoTime = now;
//     }
// if (needsDeployment && deploymentRaw) {
//   globalDashboardCache.deployment[Month] = {
//     data: deploymentRaw,
//     time: now,
//   };
// }

//     const responseData = {
//       profile:
//         userProfileCache.profile || null,

//       registeredUsers:
//         globalDashboardCache
//           .registeredUsers || [],

//       fullInfo:
//         globalDashboardCache.fullInfo || [],

//     deployedLength:
//   globalDashboardCache.deployment[Month]
//     ?.data || [],
//     };
// console.groupCollapsed("Dashboard Data Response",responseData.fullInfo);
//     dashboardResponseCache.set(userId, {
//       timestamp: now,
//       data: responseData,
//     });

//     return {
//       success: true,
//       data: responseData,
//     };
//   } catch (error) {
//     console.error(
//       "Dashboard Fetch Error:",
//       error
//     );

//     return {
//       success: false,
//       message:
//         "Failed to fetch dashboard data",
//       data: null,
//     };
//   }
// };

export const GetDashboardData = async (
  userId: string,
  Month: string
) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "UserId is required",
        data: null,
      };
    }

    const CACHE_TIME = 60 * 1000;
    const now = Date.now();

    // Connect to MongoDB
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const Users = db.collection("Registration");
    const UsersFullInfo = db.collection(
      "CompliteRegistrationInformation"
    );
    const Deployment = db.collection("Deployment");

    // Initialize profile cache
    const userProfileCache =
      (profileCache[userId] ??= {});

    // Cache validation
    const needsProfile =
      !userProfileCache.profile ||
      now - (userProfileCache.profileTime || 0) >
        CACHE_TIME;

    const needsUsers =
      !globalDashboardCache.registeredUsers ||
      now -
        (globalDashboardCache.registeredUsersTime || 0) >
        CACHE_TIME;

    const needsFullInfo =
      !globalDashboardCache.fullInfo ||
      now -
        (globalDashboardCache.fullInfoTime || 0) >
        CACHE_TIME;

    // Deployment cache
    const deploymentCache =
      globalDashboardCache.deployment[Month];

    const needsDeployment =
      !deploymentCache ||
      now - deploymentCache.time > CACHE_TIME;

    // Fetch all required data in parallel
    const [
      profileRaw,
      registeredUsersRaw,
      fullInfoRaw,
      deploymentRaw,
    ] = await Promise.all([
      // Profile
      needsProfile
        ? Users.findOne(
            { userId },
            {
              projection: {
                _id: 0,
                userId: 1,
                FirstName: 1,
                Email: 1,
              },
            }
          )
        : Promise.resolve(null),

      // Registered users
      needsUsers
        ? Users.find(
            {},
            {
              projection: {
                _id: 1,
                userId: 1,
                userType: 1,
                Surname: 1,
                FirstName: 1,
                LastName: 1,
                patientName: 1,
                AadharNumber: 1,
                Age: 1,
                Location: 1,
                ServiceArea: 1,
                ServiceState: 1,
                Email: 1,
                ContactNumber: 1,
                FinelVerification: 1,
                AddressLine1: 1,
                AddressLine2: 1,
                ClientStatus: 1,
                Status: 1,
                CurrentStatus: 1,
                Source: 1,
                NewLead: 1,
                ClientPriority: 1,
                LeadDate: 1,
                PreviewUserType: 1,
                PDRStatus: 1,
                Type: 1,
                Team: 1,
                StatusHistory: 1,
              },
            }
          ).toArray()
        : Promise.resolve(null),

      // Full registration information
      needsFullInfo
        ? UsersFullInfo.find(
            {},
            {
              projection: {
                _id: 0,
                "HCAComplitInformation.UserId": 1,
                "HCAComplitInformation.First Name": 1,
                "HCAComplitInformation.LastName": 1,
                "HCAComplitInformation.HCPAdharNumber": 1,
                "HCAComplitInformation.Date of Birth": 1,
                "HCAComplitInformation.Age": 1,
                "HCAComplitInformation.userType": 1,
                "HCAComplitInformation.Permanent Address": 1,
                "HCAComplitInformation.HCPEmail": 1,
                "HCAComplitInformation.Mobile Number": 1,
                "HCAComplitInformation.CurrentStatus": 1,
                "HCAComplitInformation.VerificationStatus": 1,
                "HCAComplitInformation.FinelVerification": 1,
                "HCAComplitInformation.EmailVerification": 1,
                "HCAComplitInformation.ClientStatus": 1,
                "HCAComplitInformation.Status": 1,
                "HCAComplitInformation.provider": 1,
                "HCAComplitInformation.payTerms": 1,
                "HCAComplitInformation.PaymentforStaff": 1,
                "HCAComplitInformation.Current Address": 1,
                "HCAComplitInformation.Experience": 1,
                "HCAComplitInformation.MonthlyExpenses": 1,
                "HCAComplitInformation.ApprovedBy": 1,
                "HCAComplitInformation.Gender": 1,
                "HCAComplitInformation.Surname": 1,
                "HCAComplitInformation.PermanentState": 1,
                "HCAComplitInformation.Aadhar Card No": 1,
              },
            }
          ).toArray()
        : Promise.resolve(null),

      // Deployment data
      needsDeployment
        ? Deployment.find(
            { Month },
            {
              projection: {
                _id: 0,
              },
            }
          ).toArray()
        : Promise.resolve(deploymentCache.data),
    ]);

    // Process profile
    if (needsProfile) {
      userProfileCache.profile = profileRaw
        ? Object.fromEntries(
            Object.entries(profileRaw).map(
              ([key, value]) => [
                key,
                safeDecrypt(value),
              ]
            )
          )
        : null;

      userProfileCache.profileTime = now;
    }

    // Process registered users
    if (needsUsers && registeredUsersRaw) {
      const decryptedUsers = new Array(
        registeredUsersRaw.length
      );

      for (
        let i = 0;
        i < registeredUsersRaw.length;
        i++
      ) {
        const user = registeredUsersRaw[i];

        const decryptedUser: any = {
          ...user,
          _id: user._id?.toString() ?? null,
        };

        for (const key in user) {
          const value = user[key];

          if (
            value &&
            typeof value === "object" &&
            "iv" in value &&
            "content" in value
          ) {
            try {
              decryptedUser[key] = decrypt(
                value as {
                  iv: string;
                  content: string;
                }
              );
            } catch {
              decryptedUser[key] = value;
            }
          }
        }

        decryptedUsers[i] = decryptedUser;
      }

      globalDashboardCache.registeredUsers =
        decryptedUsers;

      globalDashboardCache.registeredUsersTime =
        now;
    }

    // Process full information
    if (needsFullInfo && fullInfoRaw) {
      const processedFullInfo = new Array(
        fullInfoRaw.length
      );

      for (
        let i = 0;
        i < fullInfoRaw.length;
        i++
      ) {
        const user = fullInfoRaw[i];

        const info =
          user.HCAComplitInformation || {};

        processedFullInfo[i] = {
          ...user,
          HCAComplitInformation: {
            UserId: info.UserId,

            HCPFirstName: safeDecrypt(
              info["First Name"]
            ),

            HCPSurName: safeDecrypt(
              info.Surname
            ),

            LastName: info.LastName,

            HCPAdharNumber: safeDecrypt(
              info["Aadhar Card No"]
            ),

            DateOfBirth: info["Date of Birth"],

            Age: safeDecrypt(info.Age),

            userType: info.userType,

            PermanentAddress: safeDecrypt(
              info["Permanent Address"]
            ),

            HCPEmail: safeDecrypt(info.HCPEmail),

            HCPContactNumber: safeDecrypt(
              info["Mobile Number"]
            ),

            MonthlyExpenses: info.MonthlyExpenses,

            CurrentStatus:
              info.CurrentStatus || "Leave",

            CurrentAddress: info["Current Address"],

            VerificationStatus:
              info.VerificationStatus,

            FinelVerification:
              info.FinelVerification,

            EmailVerification:
              info.EmailVerification,

            ClientStatus: info.ClientStatus,

            Status: info.Status,

            Experience: info.Experience,

            Provider: info.provider,

            PayTerms: info.payTerms,

            PaymentforStaff: info.PaymentforStaff,

            ApprovedBy: info.ApprovedBy,

            Gender: info.Gender,

            PermanentState: info.PermanentState,
          },
        };
      }

      globalDashboardCache.fullInfo =
        processedFullInfo;

      globalDashboardCache.fullInfoTime = now;
    }

    // Update deployment cache
    if (needsDeployment && deploymentRaw) {
      globalDashboardCache.deployment[Month] = {
        data: deploymentRaw,
        time: now,
      };
    }

    // Prepare response
    const responseData = {
      profile: userProfileCache.profile || null,

      registeredUsers:
        globalDashboardCache.registeredUsers || [],

      fullInfo:
        globalDashboardCache.fullInfo || [],

      deployedLength:
        globalDashboardCache.deployment[Month]?.data ||
        [],
    };

    // Avoid logging the entire dataset
    dashboardResponseCache.set(userId, {
      timestamp: now,
      data: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error("Dashboard Fetch Error:", error);

    return {
      success: false,
      message: "Failed to fetch dashboard data",
      data: null,
    };
  }
};

export const UpdateClientTeam = async (
  ImpClientId: any,
  ImpTeamValue: any
) => {
  try {
    const cluster = await clientPromise
    const db = cluster.db("CurateInformation")
    const collection = db.collection("Registration")


    const result = await collection.updateMany(
      {userId: ImpClientId},
      {
        $set: {
          Team:ImpTeamValue
        }
      },
      {
        upsert: true   
      }
    )

    return {
      success: true,
      message:
        result.upsertedCount > 0
          ? "New Team Created"
          : result.modifiedCount === 0
          ? "No changes made"
          : "Client Team updated Successfully"
    }
  } catch (e) {
    console.error("UpdateClientTimeSheet Error:", e)
    return {
      success: false,
      message: "Update failed"
    }
  }
}

export const GetQuestionsfromDatabase = async (Imptype: string) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Questions");

    // Select the field based on Imptype
    const questionField =
      Imptype === "Replacement"
        ? "ReplacementQuestions"
        : Imptype === "Termination"
        ? "TerminationQuestions"
        : null;

    if (!questionField) {
      throw new Error("Invalid Imptype. Use Replacement or Termination.");
    }

    const getQuestions = await collection.findOne(
      { [questionField]: { $exists: true } },
      {
        projection: {
          [questionField]: 1,
          _id: 0,
        },
      }
    );

    return getQuestions?.[questionField] ?? [];
  } catch (error) {
    console.error("Error fetching questions:", error);
    throw error;
  }
};
// 
// export const GetDashboardData = async (
//   userId: string
// ) => {
//   try {
//     if (!userId) {
//       return {
//         success: false,
//         message: "UserId is required",
//         data: null,
//       };
//     }

//     const CACHE_TIME = 7 * 60 * 1000;
//     const now = Date.now();

//     const cluster = await clientPromise;
//     const db = cluster.db("CurateInformation");

//     const Users = db.collection("Registration");
//     const UsersFullInfo = db.collection(
//       "CompliteRegistrationInformation"
//     );
//     const Deployment = db.collection("Deployment");

//     // ==========================
//     // PROFILE CACHE (PER USER)
//     // ==========================

//     if (!profileCache[userId]) {
//       profileCache[userId] = {};
//     }

//     const userProfileCache =
//       profileCache[userId];

//     let profile = userProfileCache.profile;

//     const needsProfile =
//       !profile ||
//       now -
//         (userProfileCache.profileTime || 0) >
//         CACHE_TIME;

//     if (needsProfile) {
//       const profileRaw = await Users.findOne(
//         { userId },
//         {
//           projection: {
//             _id: 0,
//             userId: 1,
//             FirstName: 1,
//             Email: 1,
//           },
//         }
//       );

//       profile =
//         profileRaw &&
//         Object.fromEntries(
//           Object.entries(profileRaw).map(
//             ([key, value]) => [
//               key,
//               safeDecrypt(value),
//             ]
//           )
//         );

//       userProfileCache.profile = profile;
//       userProfileCache.profileTime = now;
//     }

//     // ==========================
//     // GLOBAL CACHE CHECKS
//     // ==========================

//     const needsUsers =
//       !globalDashboardCache.registeredUsers ||
//       now -
//         (globalDashboardCache.registeredUsersTime ||
//           0) >
//         CACHE_TIME;

//     const needsFullInfo =
//       !globalDashboardCache.fullInfo ||
//       now -
//         (globalDashboardCache.fullInfoTime || 0) >
//         CACHE_TIME;

//     const needsDeployment =
//       !globalDashboardCache.deployment ||
//       now -
//         (globalDashboardCache.deploymentTime ||
//           0) >
//         CACHE_TIME;

//     const [
//       registeredUsersRaw,
//       fullInfoRaw,
//       deploymentRaw,
//     ] = await Promise.all([
//       needsUsers
//         ? Users.find({}).toArray()
//         : Promise.resolve(null),

//       needsFullInfo
//         ? UsersFullInfo.find({}).toArray()
//         : Promise.resolve(null),

//       needsDeployment
//         ? Deployment.find(
//             {},
//             {
//               projection: {
//                 _id: 0,
//               },
//             }
//           ).toArray()
//         : Promise.resolve(null),
//     ]);

  

//     if (needsUsers && registeredUsersRaw) {
//       globalDashboardCache.registeredUsers =
//         registeredUsersRaw.map((user: any) => {
//           const decryptedUser: any = {
//             ...user,
//             _id: user._id?.toString() ?? null,
//           };

//           for (const [
//             key,
//             value,
//           ] of Object.entries(user)) {
//             if (
//               value &&
//               typeof value === "object" &&
//               "iv" in value &&
//               "content" in value
//             ) {
//               try {
//                 decryptedUser[key] = decrypt(
//                   value as {
//                     iv: string;
//                     content: string;
//                   }
//                 );
//               } catch {
//                 decryptedUser[key] = value;
//               }
//             }
//           }

//           return decryptedUser;
//         });

//       globalDashboardCache.registeredUsersTime =
//         now;
//     }

//     // ==========================
//     // FULL INFO
//     // ==========================

//     if (needsFullInfo && fullInfoRaw) {
//       globalDashboardCache.fullInfo =
//         fullInfoRaw.map((user: any) => {
//           const info =
//             user.HCAComplitInformation || {};

//           return {
//             ...user,
//             HCAComplitInformation: {
//               ...info,
//               HCPFirstName: safeDecrypt(
//                 info["First Name"]
//               ),
//               HCPContactNumber: safeDecrypt(
//                 info["Mobile Number"]
//               ),
//               HCPEmail: safeDecrypt(
//                 info["EmailId"]
//               ),
//               HCPSurName: safeDecrypt(
//                 info["Surname"]
//               ),
//               HCPAdharNumber: safeDecrypt(
//                 info["Aadhar Card No"]
//               ),
//               "Phone No 1": safeDecrypt(
//                 info["Phone No 1"]
//               ),
//               "Phone No 2": safeDecrypt(
//                 info["Phone No 2"]
//               ),
//               "Email Id": safeDecrypt(
//                 info["Email Id"]
//               ),
//               "Client Aadhar No": safeDecrypt(
//                 info["Client Aadhar No"]
//               ),
//               "Patient Aadhar Number":
//                 safeDecrypt(
//                   info[
//                     "Patient Aadhar Number"
//                   ]
//                 ),
//               "Alternative Client Contact":
//                 safeDecrypt(
//                   info[
//                     "Alternative Client Contact"
//                   ]
//                 ),
//             },
//           };
//         });

//       globalDashboardCache.fullInfoTime = now;
//     }

//     // ==========================
//     // DEPLOYMENT
//     // ==========================

//     if (
//       needsDeployment &&
//       deploymentRaw
//     ) {
//       globalDashboardCache.deployment =
//         deploymentRaw;

//       globalDashboardCache.deploymentTime =
//         now;
//     }

//     return {
//       success: true,
//       data: {
//         profile: profile || null,

//         registeredUsers:
//           globalDashboardCache
//             .registeredUsers || [],

//         fullInfo:
//           globalDashboardCache.fullInfo || [],

//         deployedLength:
//           globalDashboardCache.deployment ||
//           [],
//       },
//     };
//   } catch (error) {
//     console.error(
//       "Dashboard Fetch Error:",
//       error
//     );

//     return {
//       success: false,
//       message:
//         "Failed to fetch dashboard data",
//       data: null,
//     };
//   }
// };



type QualityRole =
  | "Role 1"
  | "Role 2"
  | "Role 3"
  | "Random HCA Call"
  | "Termination";

interface QualityFeedback {
  UserId: string;
  Role: QualityRole;
  SectionId: string;
  Type?: string;

  Month?: string;

  answers?: Record<string, string>;
  recordings?: Record<string, any>;
  Recording?: string | null;

  completedAt?: string;
}

const MONTHLY_ROLES: QualityRole[] = [
  "Role 1",
  "Role 3",
  "Random HCA Call",
];

const LIFETIME_ROLES: QualityRole[] = [
  "Role 2",
  "Termination",
];

export const InsertQualityInfo = async (
  ImportedInfo: QualityFeedback
) => {
  try {
    if (!ImportedInfo) {
      return {
        success: false,
        error: "Quality information is required",
      };
    }

    const UserId = String(
      ImportedInfo.UserId || ""
    ).trim();

    const Role = ImportedInfo.Role;

    const SectionId = String(
      ImportedInfo.SectionId || ""
    ).trim();

    if (!UserId) {
      return {
        success: false,
        error: "UserId is required",
      };
    }

    if (!Role) {
      return {
        success: false,
        error: "Role is required",
      };
    }

    if (!SectionId) {
      return {
        success: false,
        error: "SectionId is required",
      };
    }

    if (!ImportedInfo.answers) {
      return {
        success: false,
        error: "Answers are required",
      };
    }

    const client = await clientPromise;

    const db = client.db("CurateInformation");

    const Qualitycollection =
      db.collection("Quality");

    const completedAt =
      ImportedInfo.completedAt
        ? new Date(ImportedInfo.completedAt)
        : new Date();

    if (Number.isNaN(completedAt.getTime())) {
      return {
        success: false,
        error: "Invalid completedAt date",
      };
    }

    /*
     * =====================================================
     * ROLE 2
     *
     * ONCE IN LIFETIME
     *
     * UserId + Role
     * =====================================================
     */

    if (LIFETIME_ROLES.includes(Role)) {
      const existing =
        await Qualitycollection.findOne({
          UserId,
          Role,
        });

      if (existing) {
        return {
          success: false,
          alreadyCompleted: true,
          error:
            "This feedback has already been completed.",
          data: existing,
        };
      }
    }

    /*
     * =====================================================
     * MONTHLY ROLES
     *
     * Role 1
     * Role 3
     * Random HCA Call
     *
     * 30 DAYS FROM completedAt
     * =====================================================
     */

    if (MONTHLY_ROLES.includes(Role)) {
      const existing =
        await Qualitycollection
          .find({
            UserId,
            Role,
          })
          .sort({
            completedAt: -1,
          })
          .limit(1)
          .next();

      if (existing?.completedAt) {
        const lastCompletedAt =
          new Date(existing.completedAt);

        const nextAvailableDate =
          new Date(lastCompletedAt);

        nextAvailableDate.setDate(
          nextAvailableDate.getDate() + 30
        );

        const now = new Date();

        if (
          now < nextAvailableDate
        ) {
          const millisecondsRemaining =
            nextAvailableDate.getTime() -
            now.getTime();

          const daysRemaining = Math.ceil(
            millisecondsRemaining /
              (1000 * 60 * 60 * 24)
          );

          return {
            success: false,
            alreadyCompleted: true,
            locked: true,
            error:
              "This feedback is not available yet.",
            lastCompletedAt,
            nextAvailableDate,
            daysRemaining,
            data: existing,
          };
        }
      }
    }

    /*
     * =====================================================
     * PREPARE DOCUMENT
     * =====================================================
     */

    const QualityDocument = {
      ...ImportedInfo,

      UserId,

      Role,

      SectionId,

      Type:
        ImportedInfo.Type || "HCA",

      completedAt,

      createdAt: new Date(),

      updatedAt: new Date(),
    };

    /*
     * =====================================================
     * INSERT
     * =====================================================
     */

    const PostData =
      await Qualitycollection.insertOne(
        QualityDocument
      );

    if (!PostData.acknowledged) {
      return {
        success: false,
        error:
          "Failed to insert Quality information",
      };
    }

    return {
      success: true,

      insertedId:
        PostData.insertedId,

      Role,

      SectionId,

      completedAt,

      message:
        "Quality information saved successfully.",
    };

  } catch (error: any) {

    console.error(
      "InsertQualityInfo Error:",
      error
    );

    return {
      success: false,
      error:
        "Unable to insert Quality information",
    };
  }
};




export const InsertNewTraining=async(ImpnewMaterial:any)=>{
  try{
 const client = await clientPromise;
    const db = client.db("CurateInformation");

    const CompanyTraingCollection =
      db.collection("TraingInformation");

      const PostInformationData=await CompanyTraingCollection.insertOne(ImpnewMaterial)
         if (!PostInformationData.acknowledged) {
      return {
        success: false,
        error: "Failed to post company policy",
      };
    }

    // IMPORTANT: return success response
    return {
      success: true,
      message: "Company Training posted successfully",
      data: {
        insertedId: PostInformationData.insertedId,
      },
    };
  }catch(err:any){

  }
}

export const GetTrainings = async () => {
  try {
    const client = await clientPromise;

    const db = client.db("CurateInformation");

    const TrainingCollection = db.collection("TraingInformation");

    const trainingData = await TrainingCollection
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    return {
      success: true,
      message: "Training data fetched successfully",
      data: trainingData,
    };
  } catch (err: any) {
    console.error("GetTraining Error:", err);

    return {
      success: false,
      error: "Failed to fetch training data",
      message: err?.message || "Database error",
    };
  }
};

export const UpdateFileName= async(impDetails:any,NewName:any)=>{
  try{
  const client = await clientPromise;

    const db = client.db("CurateInformation");

    const TrainingCollection = db.collection("TraingInformation");

    const UpdateInformation=await TrainingCollection.updateOne({

      id:impDetails.id,
      url:impDetails.url
    },{
  $set: {
          title:NewName,
        },


    })


    if (UpdateInformation.matchedCount === 0) {
      return {
        success: false,
        message: "User not found.",
      };
    }

    

    return {
      success: true,
      message: "Name Updated successfully.",
    };
  }catch(err:any){

  }
}


export const DeleteTraing= async(impDetails:any)=>{
  try{
  const client = await clientPromise;

    const db = client.db("CurateInformation");

    const TrainingCollection = db.collection("TraingInformation");

    const UpdateInformation=await TrainingCollection.deleteOne({

      id:impDetails.id,
      url:impDetails.url
    })


      if (UpdateInformation.deletedCount === 0) {
      return {
        success: false,
        error: "Training not found",
      };
    }

    return {
      success: true,
      message: "Training deleted successfully",
    };
  }catch(err:any){

  }
}
export const PostCompanyPolicy = async (ImportedInfo: any) => {
  try {
    if (!ImportedInfo) {
      return {
        success: false,
        error: "Imported policy information is required",
      };
    }

    const client = await clientPromise;
    const db = client.db("CurateInformation");

    const CompanyPolicyCollection =
      db.collection("CompanyPolicy");

    const PostData =
      await CompanyPolicyCollection.insertOne(ImportedInfo);

    if (!PostData.acknowledged) {
      return {
        success: false,
        error: "Failed to post company policy",
      };
    }

    // IMPORTANT: return success response
    return {
      success: true,
      message: "Company policy posted successfully",
      data: {
        insertedId: PostData.insertedId,
      },
    };
  } catch (error) {
    console.error("PostCompanyPolicy Error:", error);

    return {
      success: false,
      error: "Unable to post company policy",
    };
  }
};
export const GetCompanyPolicies = async () => {
  try {
    const client = await clientPromise;
    const db = client.db("CurateInformation");

    const CompanyPolicyCollection =
      db.collection("CompanyPolicy");

    const policies = await CompanyPolicyCollection
      .find({})
      .sort({ _id: -1 })
      .toArray();

    return {
      success: true,
      data: policies,
    };
  } catch (error) {
    console.error(
      "GetCompanyPolicies Error:",
      error
    );

    return {
      success: false,
      error: "Unable to fetch company policies",
    };
  }
};

export const GetAIDashboardData = async (
  monthKey?: string
) => {
  try {
    const cluster = await clientPromise;

    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const query: any = {};

    if (monthKey) {
      query.Month = monthKey;
    }

    const deploymentData = await collection
      .find(query)
      .project({
        _id: 1,

        ClientId: 1,
        ClientName: 1,
        patientName: 1,

        HCAId: 1,
        HCAName: 1,

        Status: 1,
        ServiceState: 1,
        Month: 1,

        StartDate: 1,
        EndDate: 1,

        cPay: 1,
        cTotal: 1,

        hcpPay: 1,
        hcpTotal: 1,

        invoice: 1,

        Attendance: 1,
        ClientAttendance: 1,

        CareTakerPrice: 1,
        payTerms: 1,
        provider: 1,
        referralName: 1,
        hcpSource: 1,
      })
      .toArray();

    return deploymentData.map((item: any) => ({
      id: item._id?.toString(),

      clientId: item.ClientId || "",
      clientName: item.ClientName || "",
      patientName: item.patientName || "",

      hcaId: item.HCAId || "",
      hcaName: item.HCAName || "",

      status: item.Status || "",
      serviceState: item.ServiceState || "",
      month: item.Month || "",

      startDate: item.StartDate || "",
      endDate: item.EndDate || "",

      clientPay: Number(item.cPay) || 0,
      clientTotal: Number(item.cTotal) || 0,

      hcpPay: Number(item.hcpPay) || 0,
      hcpTotal: Number(item.hcpTotal) || 0,

      invoice: item.invoice || "",

      attendance: item.Attendance || [],
      clientAttendance: item.ClientAttendance || [],

      careTakerPrice: item.CareTakerPrice || "",
      payTerms: item.payTerms || "",
      provider: item.provider || "",
      referralName: item.referralName || "",
      hcpSource: item.hcpSource || "",
    }));

  } catch (error) {
    console.error("GetAIDashboardData Error:", error);
    return [];
  }
};
export const DeleteCompanyPolicy = async (
  Impid: string
) => {
  try {
    if (!Impid) {
      return {
        success: false,
        error: "Company policy ID is required",
      };
    }



    const client = await clientPromise;
    const db = client.db("CurateInformation");

    const CompanyPolicyCollection =
      db.collection("CompanyPolicy");

    const result =
      await CompanyPolicyCollection.deleteOne({
        id:Impid,
      });

    if (result.deletedCount === 0) {
      return {
        success: false,
        error: "Company policy not found",
      };
    }

    return {
      success: true,
      message: "Company policy deleted successfully",
    };
  } catch (error) {
    console.error(
      "DeleteCompanyPolicy Error:",
      error
    );

    return {
      success: false,
      error: "Unable to delete company policy",
    };
  }
};
export const GetQualityInfo = async () => {
  try {
    const client = await clientPromise;

    const db =
      client.db("CurateInformation");

    const Qualitycollection =
      db.collection("Quality");

    const QualityData =
      await Qualitycollection
        .find(
          {},
          {
            projection: {
              _id: 1,

              UserId: 1,

              Role: 1,

              SectionId: 1,

              Type: 1,

              Month: 1,

              completedAt: 1,

              createdAt: 1,

              updatedAt: 1,

              answers: 1,

              recordings: 1,

              Recording: 1,
            },
          }
        )
        .sort({
          completedAt: -1,
        })
        .toArray();

    return {
      success: true,
      data: QualityData,
    };

  } catch (error) {

    console.error(
      "GetQualityInfo Error:",
      error
    );

    return {
      success: false,
      data: [],
      error:
        "Unable to get Quality information",
    };
  }
};


export const GetQualityStatus = async (
  UserId: string
) => {
  try {
    if (!UserId) {
      return {
        success: false,
        error: "UserId is required",
      };
    }

    const client = await clientPromise;

    const db =
      client.db("CurateInformation");

    const Qualitycollection =
      db.collection("Quality");

    const records =
      await Qualitycollection
        .find({
          UserId: String(UserId),
        })
        .sort({
          completedAt: -1,
        })
        .toArray();

    const now = new Date();

    /*
     * =====================================================
     * ROLE 2
     * LIFETIME
     * =====================================================
     */

    const role2 =
      records.find(
        (item: any) =>
          item.Role === "Role 2"
      );

    const role2Status = role2
      ? {
          status: "Completed",
          lastCompletedAt:
            role2.completedAt,
          data: role2,
        }
      : {
          status: "Available",
          lastCompletedAt: null,
          data: null,
        };

    /*
     * =====================================================
     * MONTHLY ROLES
     * =====================================================
     */

    const getMonthlyStatus = (
      role: string
    ) => {

      const latest =
        records.find(
          (item: any) =>
            item.Role === role
        );

      if (!latest) {
        return {
          status: "Available",
          lastCompletedAt: null,
          nextAvailableDate: null,
          daysRemaining: 0,
          data: null,
        };
      }

      const lastCompletedAt =
        new Date(
          latest.completedAt
        );

      const nextAvailableDate =
        new Date(lastCompletedAt);

      nextAvailableDate.setDate(
        nextAvailableDate.getDate() +
          30
      );

      if (
        now >=
        nextAvailableDate
      ) {
        return {
          status: "Available",
          lastCompletedAt,
          nextAvailableDate,
          daysRemaining: 0,
          data: latest,
        };
      }

      const remaining =
        Math.ceil(
          (
            nextAvailableDate.getTime() -
            now.getTime()
          ) /
            (1000 * 60 * 60 * 24)
        );

      return {
        status: "Locked",
        lastCompletedAt,
        nextAvailableDate,
        daysRemaining: remaining,
        data: latest,
      };
    };

    return {
      success: true,

      UserId: String(UserId),

      Role1:
        getMonthlyStatus("Role 1"),

      Role2:
        role2Status,

      Role3:
        getMonthlyStatus("Role 3"),

      RandomHCA:
        getMonthlyStatus(
          "Random HCA Call"
        ),

      Termination:
        records.find(
          (item: any) =>
            item.Role ===
            "Termination"
        ) || null,

      records,
    };

  } catch (error) {

    console.error(
      "GetQualityStatus Error:",
      error
    );

    return {
      success: false,
      error:
        "Unable to get Quality status",
    };
  }
};

export const InsertGoogleReview = async (
  ImportedInfo: any
) => {
  try {
    // Validate input
    if (
      !ImportedInfo ||
      typeof ImportedInfo !== "object" ||
      Array.isArray(ImportedInfo)
    ) {
      return {
        success: false,
        error: "Valid Google Review information is required",
      };
    }

    const client = await clientPromise;

    const db = client.db("CurateInformation");

    const GoogleReviewCollection =
      db.collection("GoogleReview");

    const result =
      await GoogleReviewCollection.insertOne(ImportedInfo);

    if (!result.acknowledged) {
      console.error(
        "InsertGoogleReview: MongoDB insert was not acknowledged"
      );

      return {
        success: false,
        error: "Unable to save Google Review information",
      };
    }

    return {
      success: true,
      message: "Google Review inserted successfully",
      insertedId: result.insertedId.toString(),
    };
  } catch (error) {
    console.error(
      "InsertGoogleReview Error:",
      error
    );

    return {
      success: false,
      error: "Unable to insert Google Review information",
    };
  }
};

export const GetGoogleReview = async (
) => {
  try {
    // Validate month
  

    const client = await clientPromise;

    const db = client.db("CurateInformation");

    const GoogleReviewCollection =
      db.collection("GoogleReview");

    const result =
      await GoogleReviewCollection
        .find()
        .sort({
          CreatedAt: -1,
        })
        .toArray();

    return {
      success: true,
      message: "Google Reviews fetched successfully",
      data: result,
      count: result.length,
    };
  } catch (error) {
    console.error(
      "GetGoogleReview Error:",
      error
    );

    return {
      success: false,
      error: "Unable to fetch Google Review information",
      data: [],
    };
  }
};


;

export const InsertClietFeedBackInfo = async (
  ImportedInfo: Record<string, unknown>
) => {
  try {
  
    if (
      !ImportedInfo ||
      typeof ImportedInfo !== "object" ||
      Array.isArray(ImportedInfo)
    ) {
      return {
        success: false,
        error: "Valid client feedback information is required",
      };
    }

    const client = await clientPromise;

    const db = client.db("CurateInformation");

    const ClientFeedBackCollection =
      db.collection("ClientFeedBack");

    const feedbackDocument = {
      ...ImportedInfo,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await ClientFeedBackCollection.insertOne(
      feedbackDocument
    );

    if (!result.acknowledged) {
      return {
        success: false,
        error: "Client feedback could not be inserted",
      };
    }

    return {
      success: true,
      message: "Client feedback inserted successfully",
      insertedId: result.insertedId.toString(),
    };
  } catch (error: unknown) {
    console.error("InsertClietFeedBackInfo Error:", error);

    return {
      success: false,
      error: "Unable to insert client feedback information",
    };
  }
};


export const GetClietFeedBackInfo = async (ImpMonth: string) => {
  try {
    const client = await clientPromise;

    const db = client.db("CurateInformation");

    const ClientFeedBackCollection =
      db.collection("ClientFeedBack");

    const result = await ClientFeedBackCollection
      .find(
        {
          Month: ImpMonth,
        }
      )
      .toArray();

    return {
      success: true,
      message: "Client feedback information fetched successfully",
      data: result,
      count: result.length,
    };
  } catch (error: unknown) {
    console.error("GetClietFeedBackInfo Error:", error);

    return {
      success: false,
      error: "Unable to fetch client feedback information",
      data: [],
      count: 0,
    };
  }
};


export const GetReplacementInfo = async (
  month?: string | number,
  year?: string | number
) => {
  try {
  
    const cluster = await clientPromise;

    const db = cluster.db("CurateInformation");
    const collection = db.collection("Replacement");

    const query: any = {};

    if (month && year) {
      const monthNumber = Number(month);
      const yearNumber = Number(year);

      query.StartDate = {
        $regex: `^\\d{1,2}/0?${monthNumber}/${yearNumber}$`,
      };
    } else if (month) {
      const monthNumber = Number(month);

      query.StartDate = {
        $regex: `^\\d{1,2}/0?${monthNumber}/`,
      };
    } else if (year) {
      query.StartDate = {
        $regex: `^\\d{1,2}/\\d{1,2}/${Number(year)}$`,
      };
    }


    const replacementData = await collection.find(query).toArray();

    

    return replacementData.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));
  } catch (e) {
    console.error("GetReplacementInfo Error:", e);
    throw e;
  }
};




interface ClientAgreementInput {
  Client_Id: string;
  HCA_Id: string;
  Month: string;
  StartDate:any
}

export const getClientagreementfromDb = async (
  ImpClientInformation: ClientAgreementInput
) => {
  try {
    // 1. Validate input
    if (
      !ImpClientInformation ||
      typeof ImpClientInformation.Client_Id !== "string" ||
      !ImpClientInformation.Client_Id.trim() ||
      typeof ImpClientInformation.HCA_Id !== "string" ||
      !ImpClientInformation.HCA_Id.trim() ||
      typeof ImpClientInformation.Month !== "string" ||
      !ImpClientInformation.Month.trim()
    ) {
      throw new Error("Invalid client agreement input.");
    }

    // 2. Connect to MongoDB
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const deploymentCollection = db.collection("Invoices");
console.log("Chc=",ImpClientInformation.Client_Id)
    // 3. Fetch the matching deployment
    const findDocument = await deploymentCollection.findOne(
      {
        
        ClienId:ImpClientInformation.Client_Id,

      },
      {
        projection: {
          ClientAgreementFront: 1,
          ClientAgreementBack: 1,
          ClientAgreementFullPdf: 1,
        },
        maxTimeMS: 5000,
      }
    );

    
    return findDocument;
  } catch (error) {
    console.error("Error fetching client agreement:", error);

    throw new Error("Failed to fetch client agreement.");
  }
};





export const StaffAttendecebyDate = async (ImpData: unknown) => {
  try {
    if (typeof ImpData !== "string" || !ImpData.trim()) {
      throw new Error("AttendanceDate is required and must be a valid string.");
    }

    const client = await clientPromise;
    const db = client.db("CurateInformation");

    const StaffAttendeceCollection = db.collection("EmployeesAttendance");

    const FilteredAttendeceData = await StaffAttendeceCollection
      .find(
        { AttendanceDate: ImpData.trim() },
        {
          maxTimeMS: 10000,
        }
      )
      .toArray();

    return FilteredAttendeceData;
  } catch (error) {
    console.error("StaffAttendecebyDate failed:", error);

    throw new Error("Failed to fetch staff attendance by date.");
  }
};
export const FullMonthStaffAttendecebyDate = async (ImpData: any) => {
  try {
    

    const client = await clientPromise;
    const db = client.db("CurateInformation");

    const StaffAttendeceCollection = db.collection("EmployeesAttendance");

    const FilteredAttendeceData = await StaffAttendeceCollection
      .find(
        { 
          Month:ImpData.Month,
          UserId:ImpData.UserId



         },
        {
          maxTimeMS: 10000,
        }
      )
      .toArray();

    return FilteredAttendeceData;
  } catch (error) {
    console.error("StaffAttendecebyDate failed:", error);

    throw new Error("Failed to fetch staff attendance by date.");
  }
};





export const UpdateStaffLeaveStatus = async (ImpData: any) => {
  const {
    UserId,
    AttendanceDate,
    ApprovalStatus,
    loggedInEmail,
  } = ImpData;

  if (!UserId || !AttendanceDate || !loggedInEmail) {
    throw new Error("UserId, AttendanceDate and loggedInEmail are required");
  }

  if (!["Approved", "Rejected", "Revert"].includes(ApprovalStatus)) {
    throw new Error("Invalid leave approval status");
  }

  const client = await clientPromise;
  const session = client.startSession();

  try {
    let result: any = null;

    await session.withTransaction(async () => {
      const db = client.db("CurateInformation");

      const attendanceCollection = db.collection("EmployeesAttendance");
      const registrationCollection = db.collection("Registration");

      // Find the exact leave request selected by the manager.
      const leaveRecord = await attendanceCollection.findOne(
        {
          UserId,
          AttendanceDate,
          Status: "Leave",
        },
        { session }
      );

      if (!leaveRecord) {
        throw new Error("Leave request not found");
      }

      const previousStatus = leaveRecord.ApprovalStatus || "Pending";

      const leaveType = String(
        leaveRecord.leaveType || leaveRecord.LeaveType || ""
      ).toLowerCase();

      const noOfDays = Number(leaveRecord.TotalDays)||1;

      if (!Number.isFinite(noOfDays) || noOfDays <= 0) {
        throw new Error("Invalid leave days in the leave record");
      }

      // Restore or deduct the employee's leave balance.
      const updateLeaveBalance = async (direction: "deduct" | "restore") => {
        const amount = direction === "deduct" ? -noOfDays : noOfDays;

        let balanceUpdate: any;

        if (leaveType.includes("other")) {
          // Preserve your existing OtherLeaves approval behaviour.
          balanceUpdate = {
            $inc: {
              OtherLeaves: direction === "deduct" ? -noOfDays : noOfDays,
            },
          };
        } else if (leaveType.includes("casual")) {
          balanceUpdate = {
            $inc: {
              Casual: amount,
              usedLeaves: -amount,
            },
          };
        } else if (leaveType.includes("sick")) {
          balanceUpdate = {
            $inc: {
              sick: amount,
              usedLeaves: -amount,
            },
          };
        } else {
          throw new Error(`Unsupported leave type: ${leaveType}`);
        }

        const balanceResult = await registrationCollection.updateOne(
          { userId: UserId },
          balanceUpdate,
          { session }
        );

        if (balanceResult.matchedCount === 0) {
          throw new Error("Employee registration record not found");
        }
      };

      // ------------------------------------------------
      // REVERT: Restore balance and permanently delete.
      // ------------------------------------------------
      if (ApprovalStatus === "Revert") {
        if (previousStatus === "Approved") {
          await updateLeaveBalance("restore");
        }

        // Delete all daily records belonging to this request.
        // If the request has no date range, delete only the selected record.
        const requestFilter: any = {
          UserId,
          Status: "Leave",
        };

        if (leaveRecord.FromDate != null && leaveRecord.ToDate != null) {
          requestFilter.FromDate = leaveRecord.FromDate;
          requestFilter.ToDate = leaveRecord.ToDate;
        } else {
          requestFilter.AttendanceDate = AttendanceDate;
        }

        const deleteResult = await attendanceCollection.deleteMany(
          requestFilter,
          { session }
        );

        if (deleteResult.deletedCount === 0) {
          throw new Error("Unable to delete the leave request");
        }

        result = {
          success: true,
          action: "Reverted",
          deletedCount: deleteResult.deletedCount,
          restoredDays:
            previousStatus === "Approved" ? noOfDays : 0,
          message: "Leave request reverted and deleted successfully",
        };

        return;
      }

      // ------------------------------------------------
      // APPROVE / REJECT
      // ------------------------------------------------
      if (previousStatus === ApprovalStatus) {
        result = {
          success: true,
          unchanged: true,
          message: `Leave is already ${ApprovalStatus}`,
        };
        return;
      }

      // If an approved leave changes to Rejected, restore its balance.
      if (previousStatus === "Approved" && ApprovalStatus === "Rejected") {
        await updateLeaveBalance("restore");
      }

      // Deduct balance only when moving into Approved.
      if (previousStatus !== "Approved" && ApprovalStatus === "Approved") {
        await updateLeaveBalance("deduct");
      }

  
const updateResult = await attendanceCollection.updateOne(
  {
    _id: leaveRecord._id,
    UserId,
    AttendanceDate,
    Status: "Leave",
    ApprovalStatus: previousStatus,
  },
  {
    $set: {
      ApprovalStatus,
      UpdatedAt: new Date(),
      ApprovedBy: loggedInEmail,
      ApprovedAt:
        ApprovalStatus === "Approved" ? new Date() : null,
    },
  },
  { session }
);

if (updateResult.matchedCount === 0) {
  throw new Error("Leave status was changed by another request");
}

      if (updateResult.matchedCount === 0) {
        throw new Error("Leave status was changed by another request");
      }

      result = {
        success: true,
        action: ApprovalStatus,
        message: `Leave ${ApprovalStatus.toLowerCase()} successfully`,
      };
    });

    return result;
  } catch (error) {
    console.error("UpdateStaffLeaveStatus error:", error);
    throw error;
  } finally {
    await session.endSession();
  }
};



export const Updatedailystatus = async (ImpData: any) => {
  const client = await clientPromise;
  const db = client.db("CurateInformation");

  const StaffAttendanceCollection = db.collection("EmployeesAttendance");
  const CountCollection = db.collection("Registration");

  const session = client.startSession();

  try {
    const {
      UserId,
      AttendanceDate,
      Status,
      LeaveType,
      Description,
    } = ImpData;

    if (!UserId || !AttendanceDate || !Status) {
      return {
        success: false,
        message: "UserId, AttendanceDate and Status are required.",
      };
    }

    const allowedStatuses = ["Present", "Absent", "Leave", "Halfday"];
    const allowedLeaveTypes = ["Casual", "sick", "Others"];

    if (!allowedStatuses.includes(Status)) {
      return {
        success: false,
        message: "Invalid attendance status.",
      };
    }

    if (
      Status === "Leave" &&
      !allowedLeaveTypes.includes(LeaveType)
    ) {
      return {
        success: false,
        message: "Invalid leave type.",
      };
    }

    if (
      Status === "Leave" &&
      LeaveType === "Others" &&
      !Description?.trim()
    ) {
      return {
        success: false,
        message: "Please provide a description for Other leave.",
      };
    }

    let response: any = null;

    await session.withTransaction(async () => {
      // 1. Find existing attendance
      const existingAttendance =
        await StaffAttendanceCollection.findOne(
          { UserId, AttendanceDate },
          { session }
        );

      const previousStatus = existingAttendance?.Status ?? null;
      const previousLeaveType =
        existingAttendance?.LeaveType ?? null;

      // 2. Check duplicate status
      if (
        existingAttendance &&
        previousStatus === Status &&
        (
          Status !== "Leave" ||
          (
            previousLeaveType === LeaveType &&
            (existingAttendance.Description || "") ===
              (Description || "")
          )
        )
      ) {
        response = {
          success: true,
          message: "Attendance is already up to date.",
        };
        return;
      }

      // 3. Restore previous leave
      if (existingAttendance && previousStatus === "Leave") {
        if (!allowedLeaveTypes.includes(previousLeaveType)) {
          throw new Error("INVALID_PREVIOUS_LEAVE_TYPE");
        }

        const restoreIncrement: Record<string, number> = {
          usedLeaves: -1,
        };

        if (previousLeaveType === "Others") {
          restoreIncrement.Others = -1;
        } else {
          restoreIncrement[previousLeaveType] = 1;
        }

        const restoreFilter: any = {
          userId: UserId,
          usedLeaves: { $gt: 0 },
        };

        if (previousLeaveType === "Others") {
          restoreFilter.Others = { $gt: 0 };
        }

        const restoreResult = await CountCollection.updateOne(
          restoreFilter,
          { $inc: restoreIncrement },
          { session }
        );

        if (restoreResult.matchedCount !== 1) {
          throw new Error("LEAVE_RESTORE_FAILED");
        }
      }

      // 4. Deduct new leave
      if (Status === "Leave") {
        if (LeaveType === "Others") {
          const result = await CountCollection.updateOne(
            { userId: UserId },
            {
              $inc: {
                usedLeaves: 1,
                Others: 1,
              },
            },
            { session }
          );

          if (result.matchedCount !== 1) {
            throw new Error("USER_NOT_FOUND");
          }
        } else {
          const result = await CountCollection.updateOne(
            {
              userId: UserId,
              [LeaveType]: { $gt: 0 },
            },
            {
              $inc: {
                usedLeaves: 1,
                [LeaveType]: -1,
              },
            },
            { session }
          );

          if (result.matchedCount !== 1) {
            throw new Error("INSUFFICIENT_LEAVE_BALANCE");
          }
        }
      }

      // 5. Prepare attendance data
      const now = new Date();

      const attendanceData = {
        Status,
        LeaveType: Status === "Leave" ? LeaveType : null,
        Description:
          Status === "Leave" ? (Description || "") : "",
        UpdatedAt: now,
      };

      // 6. Update existing OR create new
      if (existingAttendance) {
        const updateResult =
          await StaffAttendanceCollection.updateOne(
            {
              _id: existingAttendance._id,
              Status: previousStatus,
            },
            {
              $set: attendanceData,
            },
            { session }
          );

        if (updateResult.matchedCount !== 1) {
          throw new Error("ATTENDANCE_UPDATE_FAILED");
        }

        response = {
          success: true,
          message: "Attendance updated successfully.",
          action: "updated",
          data: {
            UserId,
            AttendanceDate,
            PreviousStatus: previousStatus,
            UpdatedStatus: Status,
            UpdatedLeaveType:
              Status === "Leave" ? LeaveType : null,
          },
        };
      } else {
        // No attendance found: create new record
        const insertResult =
          await StaffAttendanceCollection.insertOne(
  {
    UserId,
    AttendanceDate,
    ...attendanceData,
    CreatedAt: now,
    UpdatedAt: now,
    EmployeeName: ImpData.EmployeeName || "",
    ApprovalStatus: "Approved",
    Month: ImpData.Month || "",

    ...(Status === "Present" && {
      TotalWorkingMinutes: 480,
    }),

    ...(Status === "Halfday" && {
      TotalWorkingMinutes: 240,
    }),
  },
  { session }
);

        response = {
          success: true,
          message: "New attendance created successfully.",
          action: "created",
          data: {
            _id: insertResult.insertedId,
            UserId,
            AttendanceDate,
            Status,
            LeaveType:
              Status === "Leave" ? LeaveType : null,
          },
        };
      }
    });

    return response;
  } catch (error: any) {
    console.error("Updatedailystatus error:", error);

    const errorMessages: Record<string, string> = {
      ATTENDANCE_UPDATE_FAILED:
        "Attendance update failed. Please retry.",
      INSUFFICIENT_LEAVE_BALANCE:
        "Insufficient leave balance.",
      LEAVE_RESTORE_FAILED:
        "Failed to restore leave balance.",
      INVALID_PREVIOUS_LEAVE_TYPE:
        "Existing attendance has an invalid leave type.",
      USER_NOT_FOUND:
        "Employee registration not found.",
    };

    return {
      success: false,
      message:
        errorMessages[error.message] ||
        "Failed to update attendance status.",
    };
  } finally {
    await session.endSession();
  }
};




export const FetchLeavesInfo = async (ImpId: string) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");

    const GetLeaveInfo = await Collection.findOne(
      { userId
: ImpId },
      {
        projection: {
         
          Casual: 1,
          sick: 1,
          usedLeaves:1,
          OtherLeaves:1,
        },
      }
    );

    return GetLeaveInfo;
  } catch (err: unknown) {
    console.error("Error fetching leave information:", err);
    throw err;
  }
};
export const UpdateLeavesInfo = async (
  ImpId: any,
  ImpCasual: any,
  ImpSick: any
) => {
  try {
    // Validate user ID
    if (!ImpId || typeof ImpId !== "string" || !ImpId.trim()) {
      throw new Error("Valid user ID is required.");
    }

    // Validate leave values
    const Casual = Number(ImpCasual);
    const sick = Number(ImpSick);

    if (
      !Number.isFinite(Casual) ||
      !Number.isFinite(sick) ||
      Casual < 0 ||
      sick < 0 ||
      !Number.isInteger(Casual) ||
      !Number.isInteger(sick)
    ) {
      throw new Error(
        "Casual and sick leaves must be non-negative whole numbers."
      );
    }

    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");

    const result = await Collection.updateOne(
      { userId: ImpId },
      {
        $set: {
          Casual,
          sick,
        },
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "User not found.",
      };
    }

    return {
      success: true,
      message: "Leave information updated successfully.",
      modified: result.modifiedCount > 0,
    };
  } catch (err: unknown) {
    console.error("Error updating leave information:", err);
    throw err;
  }
};




export const GetBenchList = async () => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");

    const users = await collection
      .find(
        {
          "HCAComplitInformation.CurrentStatus": "Bench",
        },
        {
          projection: {
            _id: 0,
            "HCAComplitInformation.UserId": 1,
            "HCAComplitInformation.First Name": 1,
            "HCAComplitInformation.Surname": 1,
            "HCAComplitInformation.Mobile Number": 1,
            "HCAComplitInformation.Gender": 1,
            "HCAComplitInformation.Current Address": 1,
            "HCAComplitInformation.Date of Birth": 1,
            "HCAComplitInformation.ProfilePic": 1,
            "HCAComplitInformation.Languages": 1,
            "HCAComplitInformation.Experience": 1,
            "HCAComplitInformation.CurrentStatus": 1,
            "HCAComplitInformation.userType": 1,
          },
        }
      )
      .toArray();

    const data = users.map((user: any) => {
      const hca = user.HCAComplitInformation ?? {};

      return {
        UserId: hca.UserId ?? "",
        HCPFirstName: safeDecrypt(hca["First Name"]) ?? "",
        HCPSurName: safeDecrypt(hca.Surname) ?? "",
        HCPContactNumber: safeDecrypt(hca["Mobile Number"]) ?? "",
        Gender: hca.Gender ?? "",
        CurrentAddress: hca["Current Address"] ?? "",
        DateOfBirth: hca["Date of Birth"] ?? "",
        ProfilePic: hca.ProfilePic || "/Icons/DefaultProfileIcon.png",
        Languages: hca.Languages ?? "",
        Experience: hca.Experience ?? 0,
        CurrentStatus: hca.CurrentStatus ?? "",
        userType: hca.userType ?? "",
      };
    });

    return {
      success: true,
      data,
      count: data.length,
    };
  } catch (error) {
    console.error("GetBenchList Error:", error);

    return {
      success: false,
      data: [],
      count: 0,
      message: "Failed to fetch bench list",
    };
  }
};





export const RefundDetailsfromDB = async (data: any) => {
  try {
    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("Invoices");

    const result = await collection
      .aggregate([
        {
          $match: {
            ClienId: data.ClientId,
          },
        },
        {
          $group: {
            _id: null,

            // Total invoice amount
            TotalClientAmount: {
              $sum: {
                $convert: {
                  input: "$RoundedTotal",
                  to: "double",
                  onError: 0,
                  onNull: 0,
                },
              },
            },

            // Total outstanding amount
            TotalDue: {
              $sum: {
                $convert: {
                  input: "$balanceDue",
                  to: "double",
                  onError: 0,
                  onNull: 0,
                },
              },
            },

            // Total amount received from transactions
            TotalPaid: {
              $sum: {
                $reduce: {
                  input: {
                    $ifNull: ["$Trasaction", []],
                  },
                  initialValue: 0,
                  in: {
                    $add: [
                      "$$value",
                      {
                        $convert: {
                          input: "$$this.amount",
                          to: "double",
                          onError: 0,
                          onNull: 0,
                        },
                      },
                    ],
                  },
                },
              },
            },

            TotalInvoices: {
              $sum: 1,
            },
          },
        },
        {
          $project: {
            _id: 0,
            TotalClientAmount: 1,
            TotalPaid: 1,
            TotalDue: 1,
            TotalInvoices: 1,
          },
        },
      ])
      .toArray();

    const summary = result[0] || {
      TotalClientAmount: 0,
      TotalPaid: 0,
      TotalDue: 0,
      TotalInvoices: 0,
    };

    // Refund amount decided by admin
    const TotalRefund = Math.max(
      0,
      Number(data.RefundAmount) || 0
    );

    const refundDetails = {
      ...summary,
      TotalRefund,
    };

    console.log("RefundDetailsfromDB:", refundDetails);

    return refundDetails;
  } catch (error) {
    console.error("RefundDetailsfromDB Error:", error);

    throw new Error(
      "Failed to fetch refund details from the database."
    );
  }
};
