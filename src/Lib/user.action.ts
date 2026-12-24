"use server";
import { Info } from "lucide-react";
import { decrypt, encrypt, hashValue, verifySHA256 } from "./Actions";

import clientPromise from "./db";
import { TimeStamp } from "@/Redux/reducer";
import { data, symbol } from "framer-motion/client";
import { Departments, VendorFieldMap } from "./Content";
import { title } from "process";
import { getMonthYear } from "@/Redux/action";

export const UpdateDocterInformation = async (doctorInfo: {
  userType: any,
  FirstName: any,
  LastName: any,
  Qualification: any,
  Location: any,
  RegistrationNumber: any,
  College: any,
  Email: any,
  userId: any,
  OfferableService: any,
  PreferredLocationsforHomeVisits: any,
  Password: any,
  ConfirmPassword: any
  AadharNumber: any
  VerificationStatus: any,
  Age: any,
  Gender:any
  DateOfBirth:any,
  TermsAndConditions: any,
  EmailVerification: any,
   FinelVerification:any,
   
}) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");


    const existingDoctor = await collection.findOne({
      $or: [
        { Email: doctorInfo.Email },
        { RegistrationNumber: doctorInfo.RegistrationNumber },
        { AadharNumber: doctorInfo.AadharNumber, }

      ],
    });

    if (existingDoctor) {
      return {
        success: false,
        message: "An account with these details already exists.",
      };
    }

    const result = await collection.insertOne({
      ...doctorInfo,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: result.insertedId.toString(),
    };
  } catch (error) {

    throw error;
  }
};


export const UpdateNurseInfo = async (NurseInfor: {
  userType: any,
  FirstName: any,
  LastName: any,
  Age: any,
  DateOfBirth:any,
  Qualification: any,
  Location: any,
  RegistrationNumber: any,
  College: any,
  AadharNumber: any,
  Email: any,
  ContactNumber: any,
  Password: any,
  userId: any,
  ConfirmPassword: any,
  Type: any
  VerificationStatus: any,
  TermsAndConditions: any,
  EmailVerification: any,
   FinelVerification:any,
}) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");


    const existingDoctor = await collection.findOne({
      $or: [
        { Email: NurseInfor.Email },
        { RegistrationNumber: NurseInfor.ContactNumber },
        { AadharNumber: NurseInfor.AadharNumber }
      ],
    });

    if (existingDoctor) {
      return {
        success: false,
        message: "An account with these details already exists.",
      };
    }

    const result = await collection.insertOne({
      ...NurseInfor,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: result.insertedId.toString(),
    };
  } catch (error) {

    throw error;
  }
}

export const UpdateCurateFamilyInfo = async (FamilyInfo: any[]) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");


    const existingDoctors = await Promise.all(
      FamilyInfo.map((each: any) =>
        collection.findOne({
          $or: [
            { Email: each.Email },
            { RegistrationNumber: each.ContactNumber },
            { AadharNumber: each.AadharNumber }
          ]
        })
      )
    );


    const duplicates = existingDoctors.filter(doc => doc !== null);
    if (duplicates.length > 0) {
      return {
        success: false,
        message: "One or more family members already exist with these details."
      };
    }


    const result = await collection.insertMany(FamilyInfo);

    return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedIds: Object.values(result.insertedIds).map(id => id.toString()),
    };

  } catch (err: any) {
    console.error("UpdateCurateFamilyInfo error:", err);
    return {
      success: false,
      message: "An error occurred while updating family info.",
      error: err.message || "Unknown error"
    };
  }
};

export const GetUserIdwithEmail = async (Mail: string) => {
  try {
    const cluster = await clientPromise;
    const Db = cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");


    const users = await Collection
      .find({}, { projection: { Email: 1, userId: 1 } })
      .toArray();

    for (const user of users) {
      let decryptedEmail: any = user.Email;

      if (
        decryptedEmail &&
        typeof decryptedEmail === "object" &&
        "iv" in decryptedEmail &&
        "content" in decryptedEmail
      ) {
        decryptedEmail = decrypt(decryptedEmail);
      }

      if (decryptedEmail === Mail) {
        return user.userId;
      }
    }

    return null;
  } catch (err) {
    console.error("Error in GetUserIdwithEmail:", err);
    return null;
  }
};
import bcrypt from "bcryptjs";


export const SignIn= async (SignInfor: {
  Name: string;
  Password: string;
}) => {
  try {
    const identifier = SignInfor.Name.trim();

    if (!identifier || !SignInfor.Password) {
      return {
        success: false,
        message: "Enter your email/employee ID and password.",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    // 1. Existing Registration users
    const emailHash = hashValue(identifier);
    const passwordHash = hashValue(SignInfor.Password);

    const user: any = await db.collection("Registration").findOne(
      {
        emailHash,
        Password: passwordHash,
      },
      {
        projection: {
          userId: 1,
          Email: 1,
          EmailVerification: 1,
          FirstName: 1,
        },
      }
    );

    if (user) {
      if (!user.EmailVerification) {
        return {
          success: false,
          message: "Verify your Email To Login",
        };
      }

      return {
        success: true,
        userId: user.userId,
        email: user.Email ? decrypt(user.Email) : "",
        name: user.FirstName ?? "",
        accountType: "registration" as const,
      };
    }

    // 2. Staff users: email or employee ID
    const staff: any = await db.collection("StaffInformation").findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { employeeId: identifier.toUpperCase() },
      ],
    });

    if (!staff) {
      return {
        success: false,
        message: "Invalid Email or Password",
      };
    }

    if (staff.status !== "Active") {
      return {
        success: false,
        message: "Your staff account is currently frozen. Contact Admin.",
      };
    }

    const validPassword = await bcrypt.compare(
      SignInfor.Password,
      staff.passwordHash
    );

    if (!validPassword) {
      return {
        success: false,
        message: "Invalid Email or Password",
      };
    }

    return {
      success: true,
      userId: staff.employeeId,
      email: staff.email,
      name: staff.name,
      accountType: "staff" as const,
      accessTabs: staff.accessTabs ?? {
        general: [],
        accounting: [],
      },
    };
  } catch (error) {
    console.error("SignIn Error:", error);

    return {
      success: false,
      message: "Something went wrong",
    };
  }
};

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

export const IntrestedHCP = async (inputUserId: any, HCPid: any) => {
  try {
    const Cluster = await clientPromise
    const db = Cluster.db("CurateInformation")
    const collection = db.collection("Registration")
    const result = await collection.updateOne(
      { userId: inputUserId }, {
      $set: {
        SuitableHCP: HCPid
      }
    }
    )
    if (result.modifiedCount === 0) {
      return { success: false, message: 'User not found or no changes made.' };
    }

    return { success: true, message: 'Password updated Successfully.' };
  } catch (err: any) {

  }
}


export const UpdateNotIntrestInformation=async(Info:any)=>{
try{
const Cluster = await clientPromise
const db = Cluster.db("CurateInformation")
const collection = db.collection("Registration")
const Result= await collection.insertOne({
 ClientName:Info.ClientName,
ContactNumber:Info.ClientContact,
Information:Info.ClientNote,
 Type:"Irrelevant",
 LeadDate: new Date().toISOString().split("T")[0],
})
 return {
      success: true,
      message: "New Call Enquiry Marked As Irrelevant  Successfully",
      insertedId: Result.insertedId.toString(),
    };
}catch(err:any){}
}


export const UpdatePassword = async (UpdatedData: { UpdatedUserid: any, NewUpdatedPassword: any, NewConfirmUpdatedPassword: any }) => {
  try {
    const Clustor = await clientPromise
    const Db = Clustor.db("CurateInformation")
    const Collection = Db.collection("Registration")
    const inputUserId = UpdatedData.UpdatedUserid
    const result = await Collection.updateOne(
      { userId: inputUserId },
      {
        $set: {

            PasswordValue:encrypt(UpdatedData.NewUpdatedPassword),
           Password: hashValue(UpdatedData.NewUpdatedPassword),
        

        },
      }
    );



    if (result.modifiedCount === 0) {
      return { success: false, message: 'User not found or no changes made.' };
    }

    return { success: true, message: 'Password updated Successfully.' };
  } catch (err: any) {

  }
}

export const UpdateEmailVerification=async (UpdatedUserid:any) => {
  try {
    const Clustor = await clientPromise
    const Db = Clustor.db("CurateInformation")
    const Collection = Db.collection("Registration")
    const inputUserId =UpdatedUserid
    const result = await Collection.updateOne(
      { userId: inputUserId },
      {
        $set: {
          EmailVerification: true,     
        },
      }
    );



    if (result.modifiedCount === 0) {
      return { success: false, message: 'User not found or no changes made.' };
    }

    return { success: true, message: 'Password updated successfully.' };
  } catch (err: any) {

  }
}


 const normalizeVendorInput = (formData: any) => {
  const normalized: any = {};

  Object.keys(formData).forEach((label) => {
    const backendKey = VendorFieldMap[label];

    if (backendKey) {
      normalized[backendKey] = formData[label];
    }
  });

  return normalized;
};

export const UpdateVendorInformation = async (Patient: any) => {
  try {
    
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const orConditions: any[] = [];

    if (Patient.Email)
      orConditions.push({ emailHash: hashValue(Patient.Email.toLowerCase()) });

    if (Patient.ContactNumber)
      orConditions.push({ phoneHash: hashValue(Patient.ContactNumber) });

    if (Patient.AadharNumber)
      orConditions.push({ aadharHash: hashValue(Patient.AadharNumber) });

    let existing = null;
    if (orConditions.length > 0)
      existing = await collection.findOne({ $or: orConditions });

    if (existing) {
      return {
        success: false,
        message: "An account with these details already exists.",
      };
    }


    const sensitiveFields = [
      "VendorName",
      "CompanyName",
      "InstituteName",

      "Email",
      "ContactNumber",
      "PANNumber",
      "AadharNumber",

      "BankName",
      "BankAccount",
      "IFSC",
      "BankBranch",

      "Password",
      "City",
      "State",
    ];


    const encryptedData: any = {
      createdAt: new Date().toISOString(),
    };

    Object.keys(Patient).forEach((key) => {
      if (sensitiveFields.includes(key)) {
        encryptedData[key] = encrypt(Patient[key]); 
      } else {
        encryptedData[key] = Patient[key]; 
      }
    });


    if (Patient.Email)
      encryptedData.emailHash = hashValue(Patient.Email.toLowerCase());

    if (Patient.ContactNumber)
      encryptedData.phoneHash = hashValue(Patient.ContactNumber);

    if (Patient.AadharNumber)
      encryptedData.aadharHash = hashValue(Patient.AadharNumber);

    if (Patient.Password) {
      encryptedData.PasswordValue = encrypt(Patient.Password);
      encryptedData.Password = hashValue(Patient.Password);
    }


    const result = await collection.insertOne(encryptedData);

    return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: result.insertedId.toString(),
    };

  } catch (error) {
    console.error("ERROR:", error);
    throw error;
  }
};






export const UpdatePatientInformation = async (Patient: {
  userType: any,
  FirstName: any,
  LastName: any,
  Age: any,
  Location: any,
  dateofBirth: any,
  AadharNumber: any,
  PANNumber:any,
  Email: any,
  ContactNumber: any,
  Password: any,
  userId: any,
  Gender: any,
  ConfirmPassword: any,
  VerificationStatus: any,
  TermsAndConditions: any,
  FamilyMembars: any,
  EmailVerification: any,
  FinelVerification: any,
  ClientStatus:any,
  ReferdVendorId:any
}) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const existingDoctor = await collection.findOne({
      $or: [
        { emailHash: hashValue(Patient.Email.toLowerCase()) },
      
      ],
    });

    if (existingDoctor) {
      return {
        success: false,
        message: "An account with these details already exists.",
      };
    }


    const encryptedData = {
      userType: Patient.userType,
      FirstName: encrypt(Patient.FirstName),
      LastName: encrypt(Patient.LastName),
      Age: Patient.Age,
      Gender: encrypt(Patient.Gender),
      userId: Patient.userId,
      ReferdVendorId:Patient.ReferdVendorId,

      Location: encrypt(Patient.Location),
      dateofBirth: encrypt(Patient.dateofBirth),
      AadharNumber: encrypt(Patient.AadharNumber),
      PANNumber:encrypt(Patient.PANNumber),
      Email: encrypt(Patient.Email),
      ContactNumber: encrypt(Patient.ContactNumber),
      PasswordValue:encrypt(Patient.Password),
      

      emailHash: hashValue(Patient.Email.toLowerCase()),
      phoneHash: hashValue(Patient.ContactNumber),
      aadharHash: hashValue(Patient.AadharNumber),

      Password: hashValue(Patient.Password), 

      VerificationStatus: Patient.VerificationStatus,
      TermsAndConditions: Patient.TermsAndConditions,
      FamilyMembars: Patient.FamilyMembars,
      EmailVerification: Patient.EmailVerification,
      FinelVerification: Patient.FinelVerification,
      ClientStatus:Patient.ClientStatus,
      LeadDate: new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString(),
    };

    const result = await collection.insertOne(encryptedData);

    return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: result.insertedId.toString(),
    };
  } catch (error) {
    throw error;
  }
};
export const UpdateNewLeadInformation = async (FinelPostingData: any) => {
  try {


    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const encryptIfExists = (value: string | undefined | null) =>
      value ? encrypt(value) : null;

    const encryptedData = {
      userType: FinelPostingData.userType,
      FirstName: encryptIfExists(FinelPostingData.clientName),
      ContactNumber: encryptIfExists(FinelPostingData.clientPhone),
      Email: encryptIfExists(FinelPostingData.clientEmail),
      patientName: encryptIfExists(FinelPostingData.patientName),
      patientPhone: encryptIfExists(FinelPostingData.patientPhone),
      AbhaId: FinelPostingData.AbhaId,
      RelationtoPatient: FinelPostingData.RelationtoPatient,
      MainpointforPatient: FinelPostingData.MainpointforPatient,
      MainpointforPatientInfo: encryptIfExists(FinelPostingData.MainpointforPatientInfo),
      Source: encryptIfExists(FinelPostingData.Source),
      NewLead: FinelPostingData.NewLead,
      patientAge: FinelPostingData.patientAge,
      patientGender: FinelPostingData.patientGender,
      patientWeight: FinelPostingData.patientWeight,
      WeightReport: FinelPostingData.WeightReport,
      HeightReport: FinelPostingData.HeightReport,
      patientHeight: FinelPostingData.patientHeight,
      comfortableLanguages: FinelPostingData.comfortableLanguages,
      patientType: FinelPostingData.patientType,
      patientCurrentLocation: FinelPostingData.patientCurrentLocation,
      serviceLocation: encryptIfExists(FinelPostingData.serviceLocation),
      patientHomeAssistance: FinelPostingData.patientHomeAssistance,
      Gloves_Availability: FinelPostingData.Gloves_Availability,
      patientHomeNeeds: FinelPostingData.patientHomeNeeds,
      patientDrNeeds: FinelPostingData.patientDrNeeds,
      patientHealthCard: FinelPostingData.patientHealthCard,
      ServiceType: FinelPostingData.hcpType,
      NumberOfCareTakers: FinelPostingData.NumberOfCareTakers,
      OnCallSerive: FinelPostingData.OnCallSerive,
      Sessions: FinelPostingData.sessions,
      serviceSubTypes: FinelPostingData.serviceSubTypes,
      ServiceTypeWorkingHours: FinelPostingData.ServiceWorkingHours,

      SuitableHCP: FinelPostingData.SuitableHCP,
      ClientStatus: FinelPostingData.ClientStatus,
      Medications: FinelPostingData.Medications,
      PDRStatus:"Filled",
      LeadDate: FinelPostingData?.LeadDate
        ? new Date(FinelPostingData.LeadDate).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],

      ServiceArea: FinelPostingData.ServiceArea,
      TimeStampInfo: FinelPostingData.TimeStamp,
      updatedAt: new Date().toISOString(),
    };

    const result = await collection.updateOne(
      { userId: FinelPostingData.userId }, // ✅ match existing user
      {
        $set: encryptedData, 
        $setOnInsert: {
          createdAt: new Date().toISOString(),
          userId: FinelPostingData.userId,
        },
      },
      { upsert: true } 
    );

    return {
      success: true,
      message: "Lead information updated Successfully ✅",
      modifiedCount: result.modifiedCount,
      upsertedId: result.upsertedId?.toString() || null,
    };
  } catch (error) {
    console.error("Error updating patient data:", error);
    throw new Error("Failed to update lead information.");
  }
};




export const UpdatePatientRegisterCollection=async(UserIdFromLocal: any, Info: any)=>{
try{
   const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");
   const encryptedData = {
      
      FirstName: encrypt(Info.patientFullName),
      Location: Info.city,
      AadharNumber: encrypt(Info.clientAadharNo),
      Email: encrypt(Info.emailId),
      ContactNumber: encrypt(Info.phoneNo1),
    };
  const result = await collection.updateOne(
      {userId: UserIdFromLocal },
      {
        $set: {
          FirstName: encryptedData.FirstName,
          Location:encryptedData.Location,
          AadharNumber:encryptedData.AadharNumber,
          Email:encryptedData.Email,
          ContactNumber:encryptedData.ContactNumber

        },
      }
    );

    if (result.matchedCount === 0) {
      console.warn("No matching document found for the given UserId.");
      return null;
    }

    return result;
}catch(err:any){

}
}


export const UpdatePDR = async (
  UserId: string,
  Info: Record<string, any>,
  
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const encryptedFields = [
      "FirstName",
      "Email",
      "ContactNumber",
      "AadharNumber",
      "patientFullName",
      "emailId",
      "phoneNo1",
      "clientAadharNo"
    ];

    const updatePayload: Record<string, any> = {};

  
    for (const key of Object.keys(Info)) {
      const value = Info[key];

      if (encryptedFields.includes(key)) {
        updatePayload[key] = encrypt(value ?? "");
      } else {
        updatePayload[key] = value;
      }
    }
    
     
  
    const finalUpdatePayload = { ...updatePayload };
    delete finalUpdatePayload._id;
     

    const result = await collection.updateOne(
      { userId: UserId },
      { $set: finalUpdatePayload }
    );

    if (result.matchedCount === 0) {
      return { success: false, message: "User not found" };
    }

    return { success: true, message: "Patient data updated Successfully" };

  } catch (error: any) {
    console.error("Update Error:", error.message);
    return { success: false, message: error.message };
  }
};

export const PostInvoice = async (InvoiseInfo:any,AdvanceAmount:any,InvoiceNumber:any) => {
  try {
    
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");
   const now = new Date();


    const Invoice =await  collection.insertOne({
      Invoice:InvoiceNumber,
      DeployDate: InvoiseInfo.ServiceStartDate,
      ClienId:InvoiseInfo.userId,
      HCAId:InvoiseInfo.HCAId,
      SeriviceStartDate:  InvoiseInfo.ServiceStartDate,
      ServiceEndDate: InvoiseInfo.ServiceEndDate,
      Adress: InvoiseInfo.serviceLocation,
      ClientName:InvoiseInfo.FirstName,
      Patient: InvoiseInfo.patientName,
      contact: InvoiseInfo.ContactNumber,
      Email:InvoiseInfo.Email,
      AdvanceReceived: AdvanceAmount || "",
      CareTakeChare: InvoiseInfo.serviceCharges,
      RegistrationFee:InvoiseInfo.RegistrationFee,
      ClientAgreementFront: InvoiseInfo.ClientAgreementFront,
        ClientAgreementBack: InvoiseInfo.ClientAgreementBack,
      status: "Draft",
      PaymentStatus:false,
      
ServiceState:InvoiseInfo.ServiceState || "Not Provided"

    });

    return {
      success: true,
      message: "Invoice Successfully with Curate Digital AI",
 insertedId: Invoice.insertedId.toString(),
    };
    
  } catch (err: any) {

  }
}

export const PostInvoiceFromDeployment = async (InvoiseInfo:any,AdvanceAmount:any,InvoiceNumber:any,ImpDate:any,ImpLastDate:any) => {
  try {
    
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");
   const now = new Date();
// const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
// const endOfMonthFormatted = endOfMonth.toLocaleDateString("en-IN");

    const Invoice =await  collection.insertOne({
      Invoice:InvoiceNumber,
      DeployDate: ImpDate,
      ClienId:InvoiseInfo.userId,
      HCA_Id:InvoiseInfo.HCA_Id,
      HCA_Name:InvoiseInfo.HCA_Name,
      SeriviceStartDate:  ImpDate,
      ServiceEndDate: ImpLastDate,
      Adress: InvoiseInfo.serviceLocation,
      ClientName:InvoiseInfo.FirstName,
      Patient: InvoiseInfo.patientName,
      contact: InvoiseInfo.ContactNumber,
      Email:InvoiseInfo.Email,
      AdvanceReceived: AdvanceAmount || "",
      CareTakeChare: InvoiseInfo.serviceCharges,
      MonthlyPayment:InvoiseInfo.MonthlyPayment || false,

      RegistrationFee:InvoiseInfo.RegistrationFee,
      status: "Draft",
      PaymentStatus:false,
      ServiceState:InvoiseInfo.ServiceState || "Not Provided"
    });

    return {
      success: true,
      message: "Invoice Successfully with Curate Digital AI",
 insertedId: Invoice.insertedId.toString(),
    };
    
  } catch (err: any) {

  }
}


export const UpdateOrganisation = async (Organisation: {
  userType: any,
  OrganizationName: any,
  RegistrationNumber: any,
  OrganizationType: any,
  HeadName: any,
  HeadContact: any,
  Location: any,
  Email: any,
  userId: any,
  Password: any,
  ConfirmPassword: any,
  NumberOfPeople: any,
  VerificationStatus: any,
  TermsAndConditions: any,
  EmailVerification:any,
   FinelVerification:any,
}) => {

  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");


    const existingDoctor = await collection.findOne({
      $or: [
        { Email: Organisation.Email },
        { RegistrationNumber: Organisation.HeadContact },
      ],
    });

    if (existingDoctor) {
      return {
        success: false,
        message: "An account with these details already exists.",
      };
    }

    const result = await collection.insertOne({
      ...Organisation,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: result.insertedId.toString(),
    };
  } catch (err: any) {

  }


}



export const SaveInvoiceData = async (invoiceProps: {
  invoice: any,
  billTo: any,
  items: any[],
  totals: any
}) => {

  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");


    const finalInvoice = {
      ...invoiceProps.invoice,  
      ...invoiceProps.billTo,    
      items: invoiceProps.items, 
      ...invoiceProps.totals, 
      PaymentStatus:false,   
      createdAt: new Date().toISOString()
    };

    const result = await collection.insertOne(finalInvoice);

    return { success: true, insertedId: result.insertedId.toString() };

  } catch (err: any) {
    return { success: false, message: err.message };
  }
};


export const UpdateInvoiceData = async (
  invoiceInfo: any,   
  updatedProps: {
    invoice: Record<string, any>,
    billTo: Record<string, any>,
    items: any[],
    totals: Record<string, any>
  }
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");

 
    const dynamicUpdates = {
      ...updatedProps.invoice,
      ...updatedProps.billTo,
      ...updatedProps.totals,
      items: updatedProps.items,
  Invoice: updatedProps.invoice?.number,
  status:"Sent",
      updatedAt: new Date().toISOString(),
      
    };


 const filter: any = {
      ClienId: invoiceInfo.ClienId,
      SeriviceStartDate: invoiceInfo.StartDate,
      ServiceEndDate: invoiceInfo.ServiceEndDate,
    };

    // Add HCAId only if available
    if (invoiceInfo.HCAId) {
  filter.$or = [
    { HCAId: invoiceInfo.HCAId },
    { HCA_Id: invoiceInfo.HCAId },
  ];
}
;
    const result = await collection.updateOne(
     filter,   
      { $set: dynamicUpdates }
    );

    return { success: true, modifiedCount: result.modifiedCount };

  } catch (err: any) {
    return { success: false, message: err.message };
  }
};

export const UpdateClientStatusToProcessing = async () => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const result = await collection.updateMany(
      { ClientStatus: "Placed" },
      {
        $set: {
          ClientStatus: "Processing",
          updatedAt: new Date().toISOString()
        }
      }
    );

    return {
      success: true,
      modifiedCount: result.modifiedCount
    };

  } catch (err: any) {
    return {
      success: false,
      message: err.message
    };
  }
};


export const GetSentInvoiceData = async () => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");

    const result = await collection.find().toArray();

    // Convert ObjectId and Date to plain JSON values
    const formatted = result.map((item: any) => ({
      ...item,
      _id: item._id.toString(),            // Convert ObjectId
      date: item.date?.toISOString?.(),    // Convert Date to string
      dueDate: item.dueDate?.toISOString?.(),
      createdAt: item.createdAt?.toISOString?.()
    }));

    return { success: true, insertedId: formatted };

  } catch (err: any) {
    return { success: false, message: err.message };
  }
};


export const GetSentInvoiceDataforDownloadpdf = async (invoiceInfo: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");

    const filter: any = {
      ClienId: invoiceInfo.ClienId,
    };

    // Check both HCAId and HCA_Id
    if (invoiceInfo.HCAId) {
      filter.$or = [
        { HCAId: invoiceInfo.HCAId },
        { HCA_Id: invoiceInfo.HCAId },
      ];
    }



    const result = await collection.find(filter).toArray();

   

    return {
      success: true,
      data: result,
    };

  } catch (err: any) {
    console.error("GetSentInvoiceDataforDownloadpdf Error:", err);

    return {
      success: false,
      message: err.message,
    };
  }
};
export const UpdateInvoisefromDb = async (data: any) => {
  try {
    if (!data.clientId) {
      throw new Error("ClientId is required");
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");

    const filter = {
      ClienId: data.clientId,
      DeployDate: data.deployDate,
      SeriviceStartDate: data.startDate,
     
    };

    const updateDoc: any = {
      $set: {
      Invoice: data.invoiceNumber
  ? data.invoiceNumber.trim().startsWith("INV")
    ? data.invoiceNumber.trim()
    : `INV${data.invoiceNumber.trim()}`
  : "",
        ClientName: data.clientName,
        Patient: data.patientName,
        contact: data.contact,
        Email: data.email,
        Adress: data.address,
        SeriviceStartDate: data.startDate,
        ServiceEndDate: data.serviceEndDate,
        UpdatedAt: new Date(),
      },
    };

   

    const result = await collection.updateOne(filter, updateDoc);

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "Invoice not found",
      };
    }

    return {
      success: true,
      message: "Invoice updated successfully",
    };
  } catch (err: any) {
    console.error("Update Error:", err);
    return {
      success: false,
      message: err.message || "Database error",
    };
  }
};

export const UpdateStatusPayment = async (
  FilterInfor: any,
  UpdatedInformation: any
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");

    const amount = Number(UpdatedInformation.amount);

    // Additional fields only for final settlement payments
    const refundUpdate =
      UpdatedInformation.FinalSettlement === true
        ? {
            RefundProcessingStatus: "Completed",
            RefundPaidAmount: amount,
            RefundPaidDate: UpdatedInformation.PaymentDate,
            RefundPaymentUpdatedAt: new Date().toISOString(),
          }
        : {};

    const updateVerificationStatus = await collection.updateOne(
      {
        ClienId: FilterInfor.ClienId,
        SeriviceStartDate: FilterInfor.StartDate,
      },
      {
        $inc: {
          balanceDue: -amount,
        },
        $set: {
          PaymentStatus:
            UpdatedInformation.paymentType === "full",
          ...refundUpdate,
        },
        $push: {
          Trasaction: {
            ...UpdatedInformation,
          },
        },
      },
      {
        upsert: false,
      }
    );

    return {
      success: true,
      message: "Payment status updated successfully.",
      data: updateVerificationStatus,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Something went wrong.",
    };
  }
};

export interface HCAInfo {
  userType: any;
  SurName:any;
  FirstName: any;
  LastName: any;
  Gender: any;
  DateOfBirth: any;
  MaritalStatus: any;
  Nationality: any;
  AadharNumber: any;
  Age: any;
  ContactNumber: any;
  Email: any;
  Password: any;
  ConfirmPassword?: any;
  Location: any;
  VerificationStatus: any;
  TermsAndConditions: any;
  userId: any;
  FinelVerification: any;
  EmailVerification: any;
  CurrentStatus:any,
  StaffType:any,
  ReferdVedorId:any
  PreviewUserType:any,
  ClientNote:any,
  PreferdWorkingStates:any
}

export const HCARegistration = async (HCA: HCAInfo) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");


   const existingHCA = await collection.findOne({
  aadharHash: hashValue(HCA.AadharNumber),
});

if (existingHCA) {
  return {
    success: false,
    message: `${decrypt(existingHCA.Surname)} ${decrypt(existingHCA.FirstName)} ${decrypt(existingHCA.LastName)} already has an account with this Aadhaar number.`,
  };
}

    
    const encryptedData = {
   
      userType: HCA.userType,
      Surname: HCA.SurName ? encrypt(HCA.SurName) : "",
      FirstName:HCA.FirstName? encrypt(HCA.FirstName):'',
      LastName:HCA.LastName? encrypt(HCA.LastName):"",
      Gender: encrypt(HCA.Gender),
      DateOfBirth: encrypt(HCA.DateOfBirth),
      MaritalStatus: HCA.MaritalStatus,
      Nationality: HCA.Nationality,
      AadharNumber:HCA.AadharNumber? encrypt(HCA.AadharNumber):"",
      Age: HCA.Age,
      ContactNumber: encrypt(HCA.ContactNumber),
      Email: encrypt(HCA.Email),
      Location:HCA.Location,
CurrentStatus:"Training",
StaffType:HCA.StaffType,

      emailHash: hashValue(HCA.Email.toLowerCase()),
      phoneHash: hashValue(HCA.ContactNumber),
      aadharHash: hashValue(HCA.AadharNumber),

    
      Password: hashValue(HCA.Password),
      PreviewPassword:encrypt(HCA.Password),

      userId: HCA.userId,
      ReferdVedorId:HCA.ReferdVedorId,
      VerificationStatus: HCA.VerificationStatus,
      TermsAndConditions: HCA.TermsAndConditions,
      FinelVerification: HCA.FinelVerification,
      EmailVerification: HCA.EmailVerification||true,
      PreviewUserType:HCA.PreviewUserType||"HCP",
      ClientNote:HCA.ClientNote,
      PreferdWorkingStates:HCA.PreferdWorkingStates||[],
      LeadDate: new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString().split("T")[0],
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(encryptedData);

    return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: result.insertedId.toString(),
    };
  } catch (err: any) {
    console.error("Error in HCARegistration:", err);
    throw err;
  }
};

export const RegisterHCAWithProfile = async (HCA: HCAInfo, Info: any) => {
  let registrationCreated = false;
  try {
    const registrationResult = await HCARegistration(HCA);

    if (registrationResult.success !== true) {
      return registrationResult;
    }

    registrationCreated = true;

    const profileResult = await PostHCAFullRegistration(Info);

    if (profileResult.success !== true) {
      if (registrationCreated) {
        try {
          const cluster = await clientPromise;
          const db = cluster.db("CurateInformation");
          await db.collection("Registration").deleteOne({ userId: HCA.userId });
        } catch (cleanupError) {
          console.error("Rollback failed after profile save failure:", cleanupError);
        }
      }

      return {
        success: false,
        message: profileResult.message || "Full profile save failed.",
        error: profileResult.error,
      };
    }

    return {
      success: true,
      message: "Registration and profile saved successfully.",
      insertedId: registrationResult.insertedId,
    };
  } catch (err: any) {
    if (registrationCreated) {
      try {
        const cluster = await clientPromise;
        const db = cluster.db("CurateInformation");
        await db.collection("Registration").deleteOne({ userId: HCA.userId });
      } catch (cleanupError) {
        console.error("Rollback failed after registration error:", cleanupError);
      }
    }

    console.error("Error in RegisterHCAWithProfile:", err);
    return {
      success: false,
      message: err?.message || "Registration failed.",
      error: err?.message,
    };
  }
};

export const PostEmployInfo = async (EMP: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const encryptedData = {
    
      userId: EMP.UserId,
      userType: "Employee",

    
      Name: EMP.Name ? encrypt(EMP.Name) : "",
      Email: EMP.Email ? encrypt(EMP.Email) : "",
      Contact: EMP.Contact ? encrypt(EMP.Contact) : "",
      JobTitile:EMP.JobTitile||"",
      Department: EMP.Department || "",
      BloodGroup: EMP.BloodGroup || "",
      JoiningDate: EMP.JoiningDate || "",

    
      FamilyDetails: {
        FatherName: EMP.FatherName ? encrypt(EMP.FatherName) : "",
        FatherContact: EMP.FatherContact
          ? encrypt(EMP.FatherContact)
          : "",
      },
      EmergencyContact: {
        Name: EMP.EmergencyName ? encrypt(EMP.EmergencyName) : "",
        Contact: EMP.EmergencyContact
          ? encrypt(EMP.EmergencyContact)
          : "",
      },

  
      GovernmentDetails: {
        Aadhar: EMP.Aadhar ? encrypt(EMP.Aadhar) : "",
        PAN: EMP.PAN ? encrypt(EMP.PAN) : "",
      },
      BankDetails: {
        BankName: EMP.BankName ? encrypt(EMP.BankName) : "",
        AccountNumber: EMP.AccountNumber
          ? encrypt(EMP.AccountNumber)
          : "",
        IFSC: EMP.IFSC ? encrypt(EMP.IFSC) : "",
        BankAddress: EMP.BankAddress
          ? encrypt(EMP.BankAddress)
          : "",
      },

    
      Address: {
        house: EMP.Address?.house ? encrypt(EMP.Address.house) : "",
        landmark: EMP.Address?.landmark
          ? encrypt(EMP.Address.landmark)
          : "",
        city: EMP.Address?.city ? encrypt(EMP.Address.city) : "",
        state: EMP.Address?.state || "",
        pincode: EMP.Address?.pincode
          ? encrypt(EMP.Address.pincode)
          : "",
      },

    
      Documents: {
        AadharDoc: EMP.AadharDoc || "",
        PanDoc: EMP.PanDoc || "",
        BankDoc: EMP.BankDoc || "",
        AgreementDoc: EMP.AgreementDoc || "",
      },

   
      Password: hashValue(EMP.Password),
      emailHash: hashValue(EMP.Email.toLowerCase()),
      Casual:12,
      Sick:12,
      FinelVerification: true,
      EmailVerification: true,

       LeadDate: new Date().toISOString().split("T")[0],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(encryptedData);

    return {
      success: true,
      message: "Employee registered Successfully",
      insertedId: result.insertedId.toString(),
    };
  } catch (err: any) {
    console.error("Error in PostEmployInfo:", err);
    throw err;
  }
};


export const CallEnquiryRegistration = async (HCA: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");


    const encryptedContact = encrypt(HCA.ContactNumber);
    const encryptedEmail = encrypt(HCA.Email);

    const existingUser = await collection.findOne({
      $or: [
        { ContactNumber: encryptedContact },
        { Email: encryptedEmail },
      ],
    });

    if (existingUser) {
      return {
        success: false,
        message: "This contact or email is already registered",
      };
    }

    const encryptedData: any = {
      userType: HCA.userType,
      userId: HCA.userId,
title: HCA.title || "",
Patienttitle:HCA.Patienttitle||"",
      FirstName: HCA.FirstName ? encrypt(HCA.FirstName) : "",
      patientName: HCA.patientName || "",
      ContactNumber: HCA.ContactNumber,
      Email: encryptedEmail,
      patientWeight: HCA.patientWeight || "",
      WeightReport: HCA.WeightReport || "",
      HeightReport: HCA.HeightReport || "",
      patientHeight: HCA.patientHeight || "",
      patientAge: HCA.patientAge || "",
      patientGender: HCA.patientGender || "",
      clientGender: HCA.clientGender || "",
      HCPPreferGender: HCA.HCPPreferGender || "",
      PreferredLanguage: HCA.PreferredLanguage || "",
      NewLead: HCA.NewLead || "",
      CurateNewLead: HCA.CurateNewLead || '',
       HouseNumber:HCA.HouseNumber|| "",
  AddressLine1:HCA.AddressLine1|| "",
  AddressLine2:HCA.AddressLine2|| "",
      Location: HCA.Location || "",
      ServiceType: HCA.ServiceType || "",
      HealthCard: HCA.HealthCard || "",
      ClientStatus: HCA.ClientStatus || "Waiting List",
      ExpectedService: HCA.ExpectedService || "",
      ReasonForService: HCA.ReasonForService || "",
      MonthlyServiceCharge: HCA.MonthlyServiceCharge || "",
      serviceCharges: HCA.serviceCharges || "",
      RegistrationFee: HCA.RegistrationFee || 0,
      comments: [{
        Date: new Date().toISOString().split("T")[0],
        comment: HCA.ClientNote || "",
        Time: new Date().toLocaleTimeString()
      }],
      WorkingHours: HCA.WorkingHours,
      WorkType: HCA.WorkType,
      ExtraWorkingHours: HCA.ExtraWorkingHours,
      ExtraWorkType: HCA.ExtraWorkType,
serviceState:HCA.serviceState||"",
Team:HCA.Team||1,
      LeadDate: new Date().toISOString().split("T")[0],
      // createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(encryptedData);

    return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: result.insertedId.toString(),
    };
  } catch (err: any) {
    console.error("Error in HCARegistration:", err);
    throw err;
  }
};
export const PostCallEnquiryNotification = async (
  NotificationInformation: any,
  EmailList: string[],
  RegistrationFee:any
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Notifications");

    const payload = {
      clientName: NotificationInformation.ClientName,
      clientContact: NotificationInformation.ClientContact,
      clientEmail: NotificationInformation.ClientEmail,

      patientAge: NotificationInformation.patientAge,
      patientGender: NotificationInformation.patientGender,
      hcpPreferGender: NotificationInformation.HCPPreferGender,
      preferredLanguage: NotificationInformation.PreferredLanguage,

      clientArea: NotificationInformation.ClientArea,
      clientNote: NotificationInformation.ClientNote,
      RegistrationFee:RegistrationFee,
      serviceCharges: NotificationInformation.serviceCharges,
      serviceType: NotificationInformation.ServiceType,
      expectedService: NotificationInformation.ExpectedService,
      reasonForService: NotificationInformation.Reasonforservice,

      clientStatus: NotificationInformation.ClientStatus,
      patientHealthCard: NotificationInformation.patientHealthCard,
      EnquiryDate: new Date().toISOString().split("T")[0],
      NotifyEmploys:EmailList,
      
Message: `New Call Enquiry from ${NotificationInformation.ClientName} (${NotificationInformation.ClientContact}). Service Type: ${NotificationInformation.ServiceType}, Expected Service: ${NotificationInformation.ExpectedService}, Reason: ${NotificationInformation.Reasonforservice}. Client Status: ${NotificationInformation.ClientStatus}. Registration Fee: ₹${RegistrationFee}.`,
         Type:"New Call Enquiry",
      Status :"Pending",
      isRead: false,
      createdAt: new Date(),
    };

    const result = await collection.insertOne(payload);

    return {
      success: true,
      message:"Notification Send Succesfully"
    };
  } catch (err: any) {
    console.error("PostCallEnquiryNotification error:", err);

    return {
      success: false,
      error: err.message,
    };
  }
};

export const PostHCPSalaryRequest = async (
HCPInfo:any,
RequestedSalary:any,
From:any,
EffectiveDate:any,
ImpReason:any
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Notifications");

    const payload = {
      HCPId:HCPInfo.userId,
      HCPName:HCPInfo.FirstName,
      RequestedSalary:RequestedSalary,
      EffectiveDate:EffectiveDate,
      Reason:ImpReason,
      Message:`Salary Update Request for ${HCPInfo.FirstName} To ₹${RequestedSalary} Per Month, (₹${Math.round(Number(RequestedSalary) / 30)} per day) from ${From}, Reason:${ImpReason}`,
      Date:new Date().toISOString().split("T")[0],
      Type:"HCP Salary Request",
      Status :"Pending",
      Department:"HCP"
    };

    const result = await collection.insertOne(payload);

    return {
      success: true,
      message:"Notification Send Succesfully"
    };
  } catch (err: any) {
    console.error("PostCallEnquiryNotification error:", err);

    return {
      success: false,
      error: err.message,
    };
  }
};

export const PostReferalRequest = async (data: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Notifications");

    let payload: any = {
      ReferalId: data.ReferalId,
      Type: "New Referral Request",
      Status: "Pending",
      Date: new Date().toISOString().split("T")[0],
      Department: "Referral",
      referralType: data.type, // staff | lead
      percentage: data.percentage,
      amount: data.amount,
      notes: data.notes,
    };

    // 👉 STAFF REFERRAL
    if (data.type === "staff") {
      payload = {
        ...payload,
        candidateName: data.candidateName,
        email: data.email,
        phone: data.phone,
        position: data.position,
        experience: data.experience,
        company: data.company,
        relationship: data.relationship,

        Message: `Staff Referral: ${data.candidateName} applied for ${data.position} (${data.experience} exp)`,
      };
    }

    // 👉 LEAD REFERRAL
    if (data.type === "lead") {
      payload = {
        ...payload,
        clientName: data.clientName,
        patientName: data.patientName,
        location: data.location,
        phone: data.phone,
        referralSource: data.referralSource,
        referredBy: data.referredBy,

        Message: `Lead Referral: ${data.clientName} - Patient ${data.patientName} from ${data.location}`,
      };
    }

    const result = await collection.insertOne(payload);

    return {
      success: true,
      message: "Referral submitted successfully",
    };
  } catch (err: any) {
    console.error("PostReferalRequest error:", err);

    return {
      success: false,
      error: err.message,
    };
  }
};


export const PostRefundRequest = async (
ClientInfo:any,

From:any,

) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Notifications");

const payload = {
  ClientId: ClientInfo.Client_Id,
  ClientName: ClientInfo.name,
  Message: `Refund request for ${ClientInfo.name}, assigned to HCP ${ClientInfo.HCA_Name}. Service period: ${ClientInfo.StartDate} to ${new Date().toISOString().split("T")[0]} (${ClientInfo.WorkingDays} days) at ${ClientInfo.ServiceCharge} per day. Refund requested for ${ClientInfo.RefundDays} days. Reason: ${ClientInfo.reason}. Additional notes: ${ClientInfo.notes}. Requested by ${From}.`,
  HCPName: ClientInfo.HCA_Name,
  ServiceDays: ClientInfo.ServiceDays,
  Date: new Date().toISOString().split("T")[0],
  BankInformation: ClientInfo.bankDetails,
   WorkingDays: ClientInfo.WorkingDays,
    RefundDays:ClientInfo.RefundDays,
   isProfit: ClientInfo.isProfit,
    resultAmount:  ClientInfo.resultAmount,
  Type: "Refund Request",
  Status: "Pending",
  Department: "Accounts"
};

    const result = await collection.insertOne(payload);

    return {
      success: true,
      message:"Notification Send Succesfully"
    };
  } catch (err: any) {
    console.error("PostCallEnquiryNotification error:", err);

    return {
      success: false,
      error: err.message,
    };
  }
};

export const PostAttendeceEditRequest = async (
ClientInfo:any,
Reason:any,
From:any,
AbsentReason:any,
User:any
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Notifications");

    const payload = {
      ClientId: ClientInfo.Client_Id,
      ClientName: ClientInfo.name||ClientInfo.Client_Name,
      Message: `Attendece Update Request for ${ClientInfo.name||ClientInfo.Client_Name}. On ${ClientInfo.flexDate} to ${ ClientInfo.status}. Reason: ${Reason}. Requested by ${From}.`,
      HCPName: ClientInfo.HCA_Name,
      HCPId: ClientInfo.HCA_Id,    
      yearMonth: ClientInfo.yearMonth,
      flexDate: ClientInfo.flexDate,
      status: ClientInfo.status,
      Date: new Date().toISOString().split("T")[0],
      Type: "Attendance Edit Request",
      Status: "Pending",
      Department: "HCP",
      Reason:AbsentReason,
      UserAttendeceType:User
    };

    const result = await collection.insertOne(payload);

    return {
      success: true,
      message:"Notification Send Succesfully"
    };
  } catch (err: any) {
    console.error("PostCallEnquiryNotification error:", err);

    return {
      success: false,
      error: err.message,
    };
  }
};

export const UpdateNotificationType = async (
  ImpHCPId: string,
  ImpStatus: string
) => {
  try {
    if (!ImpHCPId || !ImpStatus) {
      return {
        success: false,
        message: "HCPId and Status are required",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Notifications");

  const result = await collection.updateMany(
  {
    $or: [
      { HCPId: ImpHCPId },
      { ReferalId: ImpHCPId }
    ]
  },
  {
    $set: {
      Status: ImpStatus,
      updatedAt: new Date(),
    },
  }
);

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "Notification not found",
      };
    }

    if (result.modifiedCount === 0) {
      return {
        success: true,
        message: "Status already up to date",
      };
    }

    return {
      success: true,
      message: "Notification status updated successfully",
    };
  } catch (error: unknown) {
    console.error("UpdateNotificationType error:", error);

    return {
      success: false,
      message: "Failed to update notification status",
    };
  }
};
export const UpdateRefundNotificationType = async (
  ImpHCPId: string,
  ImpStatus: string
) => {
  try {
    if (!ImpHCPId || !ImpStatus) {
      return {
        success: false,
        message: "HCPId and Status are required",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Notifications");

    const result = await collection.updateOne(
      { 
ClientId: ImpHCPId },
      {
        $set: {
          Status: ImpStatus,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "Notification not found",
      };
    }

    if (result.modifiedCount === 0) {
      return {
        success: true,
        message: "Status already up to date",
      };
    }

    return {
      success: true,
      message: "Notification status updated successfully",
    };
  } catch (error: unknown) {
    console.error("UpdateNotificationType error:", error);

    return {
      success: false,
      message: "Failed to update notification status",
    };
  }
};
export const PostFullRegistration = async (Info: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");


    const encryptedInfo = {
      "Phone No 1": encrypt(Info.phoneNo1),
      "Phone No 2":Info.phoneNo2? encrypt(Info.phoneNo2):null ,
      "Patient Full Name":encrypt(Info.patientFullName) ,
      "Date of Birth": Info.dateOfBirth,
      "Age": Number(Info.age),
      "Address": Info.address,
      "Landmark": Info.landmark,
      "City": Info.city,
      "Pin Code": Info.pinCode,
      "State": Info.state || "Telangana", 
      "EmailId": encrypt(Info.emailId),
      "Client Aadhar No": encrypt(Info.clientAadharNo),
      "Client relation to patient": Info.clientRelationToPatient,
      "Alternative Client Contact": encrypt(Info.alternativeClientContact),
      "Mode of Pay": Info.modeOfPay,
      "Registration Rs.": Number(Info.registrationRs),
      "Advance paid Rs.": Number(Info.advancePaidRs),
      "Service Type": Info.serviceType,
      "Per day charge Rs": Number(Info.perDayChargeRs),
      "Invoice Cycle": Info.invoiceCycle,
      "Stay In": Info.stayIn ,
      "Long day": Info.longDay ,
      "Long Night": Info.longNight,
      "Service start D/M/Y": Info.serviceStartDate,
      "Service end D/M/Y": Info.serviceEndDate,
      "ProfilePic": Info.ProfilePic,
      "userType": Info.userType,
      "UserId": Info.UserId,
      "patientAadharNumber":encrypt(Info.patientAadharNumber)
    };

 
    const FinelResult = await collection.insertOne({
      HCAComplitInformation: encryptedInfo,
    });

    return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: FinelResult.insertedId.toString(),
    };
  } catch (err: any) {
    console.error("Error in PostFullRegistration:", err);
    return {
      success: false,
      message: "Registration failed",
      error: err.message,
    };
  }
};


export const PostHCAFullRegistration = async (Info: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");



    const encryptedInfo = {
      Title: Info.title,
      "First Name": Info.firstName ? encrypt(Info.firstName) : null,
      Surname: Info.surname ? encrypt(Info.surname) : null,
      LastName: Info.lastName || "",
      "Father Name": Info.fatherName ? encrypt(Info.fatherName) : null,
      FatherContact: Info.fatherNameContact || null,
      MotherContact: Info.motherContact || null,
      Husbend: Info.Husbend || null,
      HusbendContact: Info.HusbendContact || null,
      "Mother Name": Info.motherName ? encrypt(Info.motherName) : null,
      "Husband Name": Info.husbandName
        ? encrypt(Info.husbandName)
        : null,
      Guardian: Info.Guardian || "",
      GuardianContact: Info.GuardianContact || "",
      Gender: Info.gender,
      "Date of Birth": Info.dateOfBirth,
      "Marital Status": Info.maritalStatus,
      referralSourceType: Info.referralSourceType,
      SiblingsInfo: Info.SiblingsInfo || [],
      earningSource: Info.earningSource || "",

      EmailId: Info.emailId ? encrypt(Info.emailId) : null,
      "Mobile Number": Info.mobileNumber
        ? encrypt(Info.mobileNumber)
        : null,
      "Aadhar Card No": Info.aadharCardNo
        ? encrypt(Info.aadharCardNo)
        : null,
      "PAN Number": Info.panNumber ? encrypt(Info.panNumber) : null,
      PermanentHouseNo: Info.PermanentHouseNo || "Not Provided",
      PermanentCity: Info.PermanentCity || "",
      PermanentState: Info.PermanentState || "",
      "Voter ID No": Info.voterIdNo ? encrypt(Info.voterIdNo) : null,
      "Ration Card No": Info.rationCardNo
        ? encrypt(Info.rationCardNo)
        : null,

      CurrentCity: Info.CurrentCity || "",
      CurrentState: Info.CurrentState || "",
      "Permanent Address": Info.permanentAddress || "",
      CurrentHouseNo: Info.CurrentHouseNo || "",
      "Current Address": Info.currentAddress || "",
      "City/Postcode Permanent": Info.cityPostcodePermanent || "",
      "City/Postcode Current": Info.cityPostcodeCurrent || "",

      "Higher Education": Info.higherEducation || "",
      "Higher Education Year Start":
        Info.higherEducationYearStart || "",
      "Higher Education Year End":
        Info.higherEducationYearEnd || "",
      "Professional Education": Info.professionalEducation || "",
      "Professional Education Year Start":
        Info.professionalEducationYearStart || "",
      "Professional Education Year End":
        Info.professionalEducationYearEnd || "",

      "Registration Council": Info.registrationCouncil || "",
      "Registration No": Info.registrationNo || "",

      HomeAssistance: Array.isArray(Info.HomeAssistance)
        ? Info.HomeAssistance.filter(
            (s: any) => s !== "Select All"
          )
        : [],

      ProfessionalSkills: Array.isArray(Info.professionalSkill)
        ? Info.professionalSkill.filter(
            (s: any) => s !== "Select All"
          )
        : [],

      HandledSkills: Array.isArray(Info.HandledSkills)
        ? Info.HandledSkills.filter(
            (s: any) => s !== "Select All"
          )
        : [],

      "Certified By": Info.certifiedBy || "",
      "Professional Work 1": Info.professionalWork1 || "",
      "Professional Work 2": Info.professionalWork2 || "",
      Experience: Info.experience || "",

      Height: Info.height || "",
      Weight: Info.weight || "",
      "Hair Colour": Info.hairColour || "",
      "Eye Colour": Info.eyeColour || "",
      Complexion: Info.complexion || "",
      "Any Deformity": Info.anyDeformity || "",
      "Mole/Body Mark 1": Info.moleBodyMark1 || "",
      "Mole/Body Mark 2": Info.moleBodyMark2 || "",

      "Report Previous Health Problems":
        Info.reportPreviousHealthProblems || "",
      "Report Current Health Problems":
        Info.reportCurrentHealthProblems || "",

      "Source of Referral": Info.sourceOfReferral || "",
      "Date of Referral": Info.dateOfReferral || "",

      "Reference 1 Name": Info.reference1Name || "",
      "Reference 1 Aadhar": Info.reference1Aadhar
        ? encrypt(Info.reference1Aadhar)
        : null,
      "Reference 1 Mobile": Info.reference1Mobile
        ? encrypt(Info.reference1Mobile)
        : null,
      "Reference 1 Address": Info.reference1Address || "",
      "Reference 1 Relationship":
        Info.reference1Relationship || "",

      "Reference 2 Name": Info.reference2Name || "",
      "Reference 2 Aadhar": Info.reference2Aadhar
        ? encrypt(Info.reference2Aadhar)
        : null,
      "Reference 2 Mobile": Info.reference2Mobile
        ? encrypt(Info.reference2Mobile)
        : null,
      "Reference 2 Address": Info.reference2Address || "",

      "Service Hours 12hrs": Boolean(Info.serviceHours12hrs),
      "Service Hours 24hrs": Boolean(Info.serviceHours24hrs),
      "Preferred Service": Info.preferredService || "",
PreferdWorkingStates: Info.PreferdWorkingStates || "",
      PaymentforStaff: Info.PaymentforStaff || "",
      NotedDtaeForHike: Info.NotedDtaeForHike || "",

      BankAccountHolderName: Info.BankAccountHolderName
        ? encrypt(Info.BankAccountHolderName)
        : null,

      BankName: Info.BankName || "",
      PaymentService: Info.PaymentService || "",

      "Payment Bank Account Number":
        Info.paymentBankAccountNumber
          ? encrypt(Info.paymentBankAccountNumber)
          : null,

      "IFSC Code": Info.ifscCode
        ? encrypt(Info.ifscCode)
        : null,

      "Bank Branch Address": Info.bankBranchAddress || "",
      "Bank Branch Name": Info.Bankbranchname || "",
      "Branch City": Info.Branchcity || "",
      "Branch State": Info.Branchstate || "",
      "Branch Pincode": Info.Branchpincode || "",

      Languages: Info.languages || "",
      Type: Info.type || "",
      Specialties: Info.specialties || "",

      userType: Info.userType,
      UserId: Info.UserId,
      DocumentSkipReason: Info.DocumentSkipReason || "",
      ProfilePic: Info.Documents?.ProfilePic || null,
   Documents: {
  ProfilePic: Info.Documents?.ProfilePic || null,
  AadharCard: Info.Documents?.AadharCard || null,
  PanCard: Info.Documents?.PanCard || null,
  AccountPassBook: Info.Documents?.AccountPassBook || null,
  CertificateOne: Info.Documents?.CertificatOne || null,
  CertificateTwo: Info.Documents?.CertificatTwo || null,
  BVR: Info.Documents?.BVR || null,
  HCPForm: Info.Documents?.HCPForm || null,
  HealthCertificate: Info.Documents?.HealthCertificate || null,
  ReferenceCertificate: Info.Documents?.ReferenceCertificate || null,
  Other: Info.Documents?.Other || null,
},
      Remarks: Info.Remarks || "",
      CreatedAt: new Date(),
    };


const FinelResult = await collection.insertOne({
  HCAComplitInformation: {
    ...encryptedInfo,
    UpdatedAt: new Date(),
  },
});

   

    return {
      success: true,
      message:
        "Your Complete Information registered Successfully with Curate Health Care Service",
      insertedId: FinelResult.insertedId.toString(),
    };
  } catch (err: any) {
    console.error("Error in PostFullRegistration:", err);

    return {
      success: false,
      message: "Registration failed",
      error: err?.message || String(err),
    };
  }
};


// ============================================================
// UPDATE PRIMARY HCA REGISTRATION
// Collection: Registration
// This follows the same structure as HCARegistration()
// ============================================================

export const UpdateHCARegistration = async (
  userId: string,
  HCA: any
) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const collection =
      db.collection("Registration");

    // --------------------------------------------------------
    // Make sure the existing HCA actually exists
    // --------------------------------------------------------

    const existingHCA =
      await collection.findOne({ userId });

    if (!existingHCA) {
      return {
        success: false,
        message: "HCA account not found",
      };
    }

    // --------------------------------------------------------
    // Clean values coming from frontend
    // --------------------------------------------------------

    const firstName =
      typeof HCA.FirstName === "string"
        ? HCA.FirstName.trim()
        : "";

    const surname =
      typeof HCA.SurName === "string"
        ? HCA.SurName.trim()
        : "";

    const lastName =
      typeof HCA.LastName === "string"
        ? HCA.LastName.trim()
        : "";

    const gender =
      typeof HCA.Gender === "string"
        ? HCA.Gender.trim()
        : "";

    const dateOfBirth =
      typeof HCA.DateOfBirth === "string"
        ? HCA.DateOfBirth.trim()
        : "";

    const maritalStatus =
      typeof HCA.MaritalStatus === "string"
        ? HCA.MaritalStatus.trim()
        : "";

    const aadharNumber =
      typeof HCA.AadharNumber === "string"
        ? HCA.AadharNumber
            .replace(/\s/g, "")
            .trim()
        : "";

    const contactNumber =
      typeof HCA.ContactNumber === "string"
        ? HCA.ContactNumber.trim()
        : "";

    const email =
      typeof HCA.Email === "string"
        ? HCA.Email.trim()
        : "";

    const location =
      typeof HCA.Location === "string"
        ? HCA.Location.trim()
        : "";

    // --------------------------------------------------------
    // Update object
    //
    // IMPORTANT:
    // Password / PreviewPassword are intentionally NOT updated
    // here. Editing an HCA profile must not reset the login
    // password.
    // --------------------------------------------------------

    const updateData: any = {
      userType:
        HCA.userType ||
        existingHCA.userType ||
        "healthcare-assistant",

      Surname: surname
        ? encrypt(surname)
        : "",

      FirstName: firstName
        ? encrypt(firstName)
        : "",

      LastName: lastName
        ? encrypt(lastName)
        : "",

      Gender: gender
        ? encrypt(gender)
        : "",

      DateOfBirth: dateOfBirth
        ? encrypt(dateOfBirth)
        : "",

      MaritalStatus:
        maritalStatus,

      Nationality:
        HCA.Nationality ||
        existingHCA.Nationality ||
        "Indian",

      AadharNumber:
        aadharNumber
          ? encrypt(aadharNumber)
          : "",

      Age:
        HCA.Age ??
        existingHCA.Age ??
        "",

      ContactNumber:
        contactNumber
          ? encrypt(contactNumber)
          : "",

      Email:
        email
          ? encrypt(email)
          : "",

      Location:
        location,

      /*
       * IMPORTANT:
       * Do not reset CurrentStatus to "Training".
       *
       * A registered HCA may already be Active,
       * Assigned, etc.
       */
   

      StaffType:
        HCA.StaffType ??
        existingHCA.StaffType ??
        "",

      ReferdVedorId:
        HCA.ReferdVedorId ??
        existingHCA.ReferdVedorId ??
        "",

      VerificationStatus:
        HCA.VerificationStatus ??
        existingHCA.VerificationStatus ??
        "Pending",

      TermsAndConditions:
        HCA.TermsAndConditions ??
        existingHCA.TermsAndConditions ??
        true,

      FinelVerification:
        HCA.FinelVerification ??
        existingHCA.FinelVerification ??
        true,

      EmailVerification:
        HCA.EmailVerification ??
        existingHCA.EmailVerification ??
        true,

      PreviewUserType:
        HCA.PreviewUserType ??
        existingHCA.PreviewUserType ??
        "HCP",

      ClientNote:
        HCA.ClientNote ??
        existingHCA.ClientNote ??
        "",

      /*
       * These fields are already being sent in your
       * original HCARegistration payload.
       */
      PreferdWorkingStates:
        Array.isArray(
          HCA.PreferdWorkingStates
        )
          ? HCA.PreferdWorkingStates
          : Array.isArray(
              existingHCA.PreferdWorkingStates
            )
          ? existingHCA.PreferdWorkingStates
          : [],

      /*
       * These family/contact fields are also part of
       * your existing Registration payload.
       */
      fatherNameContact:
        HCA.fatherNameContact ??
        existingHCA.fatherNameContact ??
        "",

      motherContact:
        HCA.motherContact ??
        existingHCA.motherContact ??
        "",

      Husbend:
        HCA.Husbend ??
        existingHCA.Husbend ??
        "",

      HusbendContact:
        HCA.HusbendContact ??
        existingHCA.HusbendContact ??
        "",

      referralSourceType:
        HCA.referralSourceType ??
        existingHCA.referralSourceType ??
        "",

      PermanentHouseNo:
        HCA.PermanentHouseNo ??
        existingHCA.PermanentHouseNo ??
        "",

      PermanentCity:
        HCA.PermanentCity ??
        existingHCA.PermanentCity ??
        "",

      /*
       * Recalculate hashes whenever these fields change.
       */
      emailHash: email
        ? hashValue(email.toLowerCase())
        : existingHCA.emailHash || "",

      phoneHash: contactNumber
        ? hashValue(contactNumber)
        : existingHCA.phoneHash || "",

      aadharHash: aadharNumber
        ? hashValue(aadharNumber)
        : existingHCA.aadharHash || "",
     Password: hashValue(HCA.Password),
      PreviewPassword:encrypt(HCA.Password),

      updatedAt: new Date(),
    };



    // --------------------------------------------------------
    // Update
    // --------------------------------------------------------

    const result =
      await collection.updateOne(
        { userId },
        {
          $set: updateData,
        }
      );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "HCA account not found",
      };
    }

    return {
      success: true,
      message:
        "HCA account updated successfully",
    };
  } catch (error: any) {
    console.error(
      "UpdateHCARegistration:",
      error
    );

    return {
      success: false,
      message:
        error?.message ||
        "Unable to update HCA account",
    };
  }
};


// ============================================================
// UPDATE COMPLETE HCA REGISTRATION
// Collection: CompliteRegistrationInformation
//
// This follows the exact field structure of
// PostHCAFullRegistration()
// ============================================================

export const UpdateHCAFullRegistration = async (
  userId: string,
  Info: any
) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const collection =
      db.collection(
        "CompliteRegistrationInformation"
      );

    // --------------------------------------------------------
    // Check existing complete profile
    // --------------------------------------------------------

    const existing =
      await collection.findOne({
        "HCAComplitInformation.UserId":
          userId,
      });

    if (!existing) {
      return {
        success: false,
        message:
          "Complete HCA profile not found",
      };
    }

    // --------------------------------------------------------
    // Normalize frontend values
    // --------------------------------------------------------

    const stringValue = (
      value: any
    ): string => {
      if (
        value === null ||
        value === undefined
      ) {
        return "";
      }

      return String(value);
    };

    const arrayValue = (
      value: any
    ): any[] => {
      if (!Array.isArray(value)) {
        return [];
      }

      return value.filter(
        (item: any) =>
          item !== "Select All"
      );
    };

    // --------------------------------------------------------
    // Documents
    //
    // IMPORTANT:
    // These names now exactly follow your
    // PostHCAFullRegistration() function.
    // --------------------------------------------------------

    const Documents = {
      ProfilePic:
        Info.Documents?.ProfilePic ||
        null,

      AadharCard:
        Info.Documents?.AadharCard ||
        Info.Documents?.AdharCard ||
        null,

      PanCard:
        Info.Documents?.PanCard ||
        null,

      AccountPassBook:
        Info.Documents?.AccountPassBook ||
        null,

      CertificateOne:
        Info.Documents?.CertificateOne ||
        Info.Documents?.CertificatOne ||
        null,

      CertificateTwo:
        Info.Documents?.CertificateTwo ||
        Info.Documents?.CertificatTwo ||
        null,

      BVR:
        Info.Documents?.BVR ||
        null,

      HCPForm:
        Info.Documents?.HCPForm ||
        Info.Documents?.HCPform ||
        null,

      HealthCertificate:
        Info.Documents?.HealthCertificate ||
        null,

      ReferenceCertificate:
        Info.Documents?.ReferenceCertificate ||
        null,

      Other:
        Info.Documents?.Other ||
        null,

      VideoFile:
        Info.Documents?.VideoFile ||
        null,
    };

    // --------------------------------------------------------
    // Build EXACT SAME structure as PostHCAFullRegistration
    // --------------------------------------------------------

    const encryptedInfo: any = {
      Title:
        Info.title || "",

      "First Name":
        Info.firstName
          ? encrypt(
              stringValue(
                Info.firstName
              )
            )
          : null,

      Surname:
        Info.surname
          ? encrypt(
              stringValue(
                Info.surname
              )
            )
          : null,

      LastName:
        Info.lastName || "",

      "Father Name":
        Info.fatherName
          ? encrypt(
              stringValue(
                Info.fatherName
              )
            )
          : null,

      FatherContact:
        Info.fatherNameContact ||
        null,

      MotherContact:
        Info.motherContact ||
        null,

      Husbend:
        Info.Husbend ||
        null,

      HusbendContact:
        Info.HusbendContact ||
        null,

      "Mother Name":
        Info.motherName
          ? encrypt(
              stringValue(
                Info.motherName
              )
            )
          : null,

      "Husband Name":
        Info.husbandName
          ? encrypt(
              stringValue(
                Info.husbandName
              )
            )
          : null,

      Guardian:
        Info.Guardian || "",

      GuardianContact:
        Info.GuardianContact || "",

      Gender:
        Info.gender || "",

      "Date of Birth":
        Info.dateOfBirth || "",

      "Marital Status":
        Info.maritalStatus || "",

      referralSourceType:
        Info.referralSourceType || "",

      SiblingsInfo:
        Array.isArray(
          Info.SiblingsInfo
        )
          ? Info.SiblingsInfo
          : [],

      earningSource:
        Info.earningSource || "",

      // ------------------------------------------------------
      // CONTACT / IDENTITY
      // ------------------------------------------------------

      EmailId:
        Info.emailId
          ? encrypt(
              stringValue(
                Info.emailId
              )
            )
          : null,

      "Mobile Number":
        Info.mobileNumber
          ? encrypt(
              stringValue(
                Info.mobileNumber
              )
            )
          : null,

      "Aadhar Card No":
        Info.aadharCardNo
          ? encrypt(
              stringValue(
                Info.aadharCardNo
              ).replace(/\s/g, "")
            )
          : null,

      "PAN Number":
        Info.panNumber
          ? encrypt(
              stringValue(
                Info.panNumber
              )
            )
          : null,

      PermanentHouseNo:
        Info.PermanentHouseNo ||
        "Not Provided",

      PermanentCity:
        Info.PermanentCity || "",

      PermanentState:
        Info.PermanentState || "",

      "Voter ID No":
        Info.voterIdNo
          ? encrypt(
              stringValue(
                Info.voterIdNo
              )
            )
          : null,

      "Ration Card No":
        Info.rationCardNo
          ? encrypt(
              stringValue(
                Info.rationCardNo
              )
            )
          : null,

      // ------------------------------------------------------
      // ADDRESS
      // ------------------------------------------------------

      CurrentCity:
        Info.CurrentCity || "",

      CurrentState:
        Info.CurrentState || "",

      "Permanent Address":
        Info.permanentAddress || "",

      CurrentHouseNo:
        Info.CurrentHouseNo || "",

      "Current Address":
        Info.currentAddress || "",

      "City/Postcode Permanent":
        Info.cityPostcodePermanent ||
        "",

      "City/Postcode Current":
        Info.cityPostcodeCurrent ||
        "",

      // ------------------------------------------------------
      // EDUCATION
      // ------------------------------------------------------

      "Higher Education":
        Info.higherEducation || "",

      "Higher Education Year Start":
        Info.higherEducationYearStart ||
        "",

      "Higher Education Year End":
        Info.higherEducationYearEnd ||
        "",

      "Professional Education":
        Info.professionalEducation ||
        "",

      "Professional Education Year Start":
        Info.professionalEducationYearStart ||
        "",

      "Professional Education Year End":
        Info.professionalEducationYearEnd ||
        "",

      "Registration Council":
        Info.registrationCouncil ||
        "",

      "Registration No":
        Info.registrationNo ||
        "",

      // ------------------------------------------------------
      // SKILLS
      // ------------------------------------------------------

      HomeAssistance:
        arrayValue(
          Info.HomeAssistance
        ),

      ProfessionalSkills:
        arrayValue(
          Info.professionalSkill
        ),

      HandledSkills:
        arrayValue(
          Info.HandledSkills
        ),

      // ------------------------------------------------------
      // PROFESSIONAL
      // ------------------------------------------------------

      "Certified By":
        Info.certifiedBy || "",

      "Professional Work 1":
        Info.professionalWork1 || "",

      "Professional Work 2":
        Info.professionalWork2 || "",

      Experience:
        Info.experience || "",

      // ------------------------------------------------------
      // PHYSICAL
      // ------------------------------------------------------

      Height:
        Info.height || "",

      Weight:
        Info.weight || "",

      "Hair Colour":
        Info.hairColour || "",

      "Eye Colour":
        Info.eyeColour || "",

      Complexion:
        Info.complexion || "",

      "Any Deformity":
        Info.anyDeformity || "",

      "Mole/Body Mark 1":
        Info.moleBodyMark1 || "",

      "Mole/Body Mark 2":
        Info.moleBodyMark2 || "",

      // ------------------------------------------------------
      // HEALTH
      // ------------------------------------------------------

      "Report Previous Health Problems":
        Info.reportPreviousHealthProblems ||
        "",

      "Report Current Health Problems":
        Info.reportCurrentHealthProblems ||
        "",

      // ------------------------------------------------------
      // REFERRAL
      // ------------------------------------------------------

      "Source of Referral":
        Info.sourceOfReferral || "",

      "Date of Referral":
        Info.dateOfReferral || "",

      // ------------------------------------------------------
      // REFERENCE 1
      // ------------------------------------------------------

      "Reference 1 Name":
        Info.reference1Name || "",

      "Reference 1 Aadhar":
        Info.reference1Aadhar
          ? encrypt(
              stringValue(
                Info.reference1Aadhar
              ).replace(/\s/g, "")
            )
          : null,

      "Reference 1 Mobile":
        Info.reference1Mobile
          ? encrypt(
              stringValue(
                Info.reference1Mobile
              )
            )
          : null,

      "Reference 1 Address":
        Info.reference1Address || "",

      "Reference 1 Relationship":
        Info.reference1Relationship ||
        "",

      // ------------------------------------------------------
      // REFERENCE 2
      // ------------------------------------------------------

      "Reference 2 Name":
        Info.reference2Name || "",

      "Reference 2 Aadhar":
        Info.reference2Aadhar
          ? encrypt(
              stringValue(
                Info.reference2Aadhar
              ).replace(/\s/g, "")
            )
          : null,

      "Reference 2 Mobile":
        Info.reference2Mobile
          ? encrypt(
              stringValue(
                Info.reference2Mobile
              )
            )
          : null,

      "Reference 2 Address":
        Info.reference2Address || "",

      // ------------------------------------------------------
      // SERVICE
      // ------------------------------------------------------

      "Service Hours 12hrs":
        Boolean(
          Info.serviceHours12hrs
        ),

      "Service Hours 24hrs":
        Boolean(
          Info.serviceHours24hrs
        ),

      "Preferred Service":
        Info.preferredService ||
        "",

      PreferdWorkingStates:
        Array.isArray(
          Info.preferredWorkStates
        )
          ? Info.preferredWorkStates
          : Array.isArray(
              Info.PreferdWorkingStates
            )
          ? Info.PreferdWorkingStates
          : [],

      // ------------------------------------------------------
      // PAYMENT
      // ------------------------------------------------------

      PaymentforStaff:
        Info.PaymentforStaff || "",

      NotedDtaeForHike:
        Info.NotedDtaeForHike || "",

      BankAccountHolderName:
        Info.BankAccountHolderName
          ? encrypt(
              stringValue(
                Info.BankAccountHolderName
              )
            )
          : null,

      BankName:
        Info.BankName || "",

      PaymentService:
        Info.PaymentService || "",

      "Payment Bank Account Number":
        Info.paymentBankAccountNumber
          ? encrypt(
              stringValue(
                Info.paymentBankAccountNumber
              )
            )
          : null,

      "IFSC Code":
        Info.ifscCode
          ? encrypt(
              stringValue(
                Info.ifscCode
              ).replace(/\s/g, "")
            )
          : null,

      "Bank Branch Address":
        Info.bankBranchAddress ||
        "",

      "Bank Branch Name":
        Info.Bankbranchname || "",

      "Branch City":
        Info.Branchcity || "",

      "Branch State":
        Info.Branchstate || "",

      "Branch Pincode":
        Info.Branchpincode || "",

      // ------------------------------------------------------
      // OTHER
      // ------------------------------------------------------

      Languages:
        Info.languages || "",

      Type:
        Info.type || "",

      Specialties:
        Info.specialties || "",

      userType:
        Info.userType ||
        "healthcare-assistant",

      UserId:
        userId,

      DocumentSkipReason:
        Info.DocumentSkipReason ||
        "",

      ProfilePic:
        Documents.ProfilePic,

      // ------------------------------------------------------
      // DOCUMENTS
      // EXACT CURRENT STRUCTURE
      // ------------------------------------------------------

      Documents,

      Remarks:
        Info.Remarks || "",

      /*
       * UpdatedAt is inside HCAComplitInformation,
       * just like your current insert structure.
       */
      UpdatedAt:
        new Date(),
    };

    // --------------------------------------------------------
    // UPDATE EXISTING DOCUMENT
    // --------------------------------------------------------

    const result =
      await collection.updateOne(
        {
          "HCAComplitInformation.UserId":
            userId,
        },
        {
          $set: {
            HCAComplitInformation:
              encryptedInfo,
          },
        }
      );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message:
          "Complete HCA profile not found",
      };
    }

    return {
      success: true,
      message:
        "Complete HCA information updated successfully",
    };
  } catch (error: any) {
    console.error(
      "UpdateHCAFullRegistration:",
      error
    );

    return {
      success: false,
      message:
        error?.message ||
        "Unable to update complete HCA information",
    };
  }
};


const isEncryptedValue = (value: any): boolean => {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.iv === "string" &&
    typeof value.content === "string"
  );
};

const safeDecryptHCA = (value: any): string => {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  /*
   * Your encrypt() function stores values like:
   *
   * {
   *   iv: "...",
   *   content: "..."
   * }
   *
   * MongoDB returns that object directly.
   */
  if (isEncryptedValue(value)) {
    try {
      const decrypted = decrypt(value);

      if (
        decrypted === null ||
        decrypted === undefined
      ) {
        return "";
      }

      return String(decrypted);
    } catch (error) {
      console.error(
        "Encrypted object decryption failed:",
        error
      );

      return "";
    }
  }

  /*
   * Some old records may contain the encrypted object
   * as a JSON string.
   */
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);

      if (isEncryptedValue(parsed)) {
        const decrypted = decrypt(parsed);

        if (
          decrypted === null ||
          decrypted === undefined
        ) {
          return "";
        }

        return String(decrypted);
      }

      // Normal plain string
      return value;
    } catch {
      // Normal plain string
      return value;
    }
  }

  /*
   * Keep numeric / boolean values usable by the form.
   */
  if (
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  return "";
};

const safePlainString = (value: any): string => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  return "";
};

const decryptHCAArray = (value: any): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      /*
       * Arrays are normally plain strings in your
       * PostHCAFullRegistration function.
       *
       * This also supports encrypted array items
       * if any old record contains them.
       */
      return safeDecryptHCA(item);
    })
    .filter(
      (item) => item !== ""
    );
};

export const GetHCACompleteInformation = async (
  userId: string
) => {
  try {
    if (!userId) {
      return null;
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    // =====================================================
    // PRIMARY REGISTRATION
    // Collection: Registration
    // =====================================================

    const registration = await db
      .collection("Registration")
      .findOne({
        userId,
      });

    // =====================================================
    // COMPLETE REGISTRATION
    // Collection: CompliteRegistrationInformation
    // =====================================================

    const complete = await db
      .collection(
        "CompliteRegistrationInformation"
      )
      .findOne({
        "HCAComplitInformation.UserId": userId,
      });

    if (!registration && !complete) {
     

      return null;
    }

    const primary: any = registration || {};

    const full: any =
      complete?.HCAComplitInformation || {};

    const docs: any =
      full.Documents || {};

    

    // =====================================================
    // SUPPORT CURRENT + OLD FIELD NAMES
    // =====================================================

    const professionalSkills =
      full.ProfessionalSkills ??
      full["Professional Skill"] ??
      [];

    const homeAssistance =
      full.HomeAssistance ??
      full["Home Assistance"] ??
      [];

    const handledSkills =
      full.HandledSkills ??
      full["Handled Skills"] ??
      [];

    // Current version:
    // Documents.CertificateOne
    //
    // Older version:
    // Documents.CertificatOne
    const certificateOne =
      docs.CertificateOne ??
      docs.CertificatOne ??
      "";

    const certificateTwo =
      docs.CertificateTwo ??
      docs.CertificatTwo ??
      "";

    const hcpForm =
      docs.HCPForm ??
      docs.HCPform ??
      "";

    const aadharDocument =
      docs.AadharCard ??
      docs.AdharCard ??
      "";

    // =====================================================
    // FINAL NORMALIZED OBJECT
    // =====================================================

    const result = {
      userId,

      // ===================================================
      // PRIMARY ACCOUNT INFORMATION
      // ===================================================

      firstName: safeDecryptHCA(
        primary.FirstName ??
          full["First Name"]
      ),

      surname: safeDecryptHCA(
        primary.Surname ??
          full.Surname
      ),

      lastName: safeDecryptHCA(
        primary.LastName ??
          full.LastName
      ),

      gender:
        primary.Gender !== undefined
          ? safeDecryptHCA(primary.Gender)
          : safePlainString(full.Gender),

      dateOfBirth:
        primary.DateOfBirth !== undefined
          ? safeDecryptHCA(
              primary.DateOfBirth
            )
          : safePlainString(
              full["Date of Birth"]
            ),

      maritalStatus:
        primary.MaritalStatus !== undefined
          ? safeDecryptHCA(
              primary.MaritalStatus
            )
          : safePlainString(
              full["Marital Status"]
            ),

      emailId: safeDecryptHCA(
        primary.Email ??
          full.EmailId
      ),

      mobileNumber: safeDecryptHCA(
        primary.ContactNumber ??
          full["Mobile Number"]
      ),

      aadharCardNo: safeDecryptHCA(
        primary.AadharNumber ??
          full["Aadhar Card No"]
      ).replace(/\s/g, ""),

      VerificationStatus:
        safePlainString(
          primary.VerificationStatus
        ) || "Pending",

      PreviewUserType:
        safePlainString(
          primary.PreviewUserType
        ) ||
        safePlainString(full.PreviewUserType) ||
        "HCA",

      CurrentStatus:
        safePlainString(
          primary.CurrentStatus
        ) ||
        safePlainString(full.CurrentStatus) ||
        "Training",

      preferredWorkStates:
        Array.isArray(
          primary.PreferdWorkingStates
        )
          ? primary.PreferdWorkingStates
          : Array.isArray(
              full.PreferdWorkingStates
            )
          ? full.PreferdWorkingStates
          : [],

      // ===================================================
      // FAMILY INFORMATION
      // ===================================================

      fatherName: safeDecryptHCA(
        full["Father Name"]
      ),

      fatherNameContact:
        safePlainString(
          full.FatherContact
        ),

      motherName: safeDecryptHCA(
        full["Mother Name"]
      ),

      motherContact:
        safePlainString(
          full.MotherContact
        ),

      /*
       * Your CURRENT Post function stores:
       *
       * Husbend: Info.Husbend
       *
       * so this is preferred.
       *
       * Old records may contain:
       * Husband Name
       */
      Husbend: safeDecryptHCA(
        full.Husbend ??
          full["Husband Name"]
      ),

      HusbendContact:
        safePlainString(
          full.HusbendContact
        ),

      Guardian:
        safePlainString(
          full.Guardian
        ),

      GuardianContact:
        safePlainString(
          full.GuardianContact
        ),

      earningSource:
        safePlainString(
          full.earningSource
        ),

      // ===================================================
      // IDENTITY
      // ===================================================

      panNumber: safeDecryptHCA(
        full["PAN Number"]
      ),

      // ===================================================
      // ADDRESS
      // ===================================================

      PermanentHouseNo:
        safePlainString(
          full.PermanentHouseNo
        ),

      PermanentCity:
        safePlainString(
          full.PermanentCity
        ),

      PermanentState:
        safePlainString(
          full.PermanentState
        ),

      permanentAddress:
        safePlainString(
          full["Permanent Address"]
        ),

      CurrentHouseNo:
        safePlainString(
          full.CurrentHouseNo
        ),

      CurrentCity:
        safePlainString(
          full.CurrentCity
        ),

      CurrentState:
        safePlainString(
          full.CurrentState
        ),

      currentAddress:
        safePlainString(
          full["Current Address"]
        ),

      cityPostcodePermanent:
        safePlainString(
          full["City/Postcode Permanent"]
        ),

      cityPostcodeCurrent:
        safePlainString(
          full["City/Postcode Current"]
        ),
PaymentHistory: full.PaymentHistory || [],
HikeHistory: full.SalaryHistory || [],
      // ===================================================
      // EDUCATION
      // ===================================================
Reviews: full.Reviews,
      higherEducation:
        safePlainString(
          full["Higher Education"]
        ),

      higherEducationYearStart:
        safePlainString(
          full[
            "Higher Education Year Start"
          ]
        ),

      higherEducationYearEnd:
        safePlainString(
          full[
            "Higher Education Year End"
          ]
        ),

      professionalEducation:
        safePlainString(
          full["Professional Education"]
        ),

      professionalEducationYearStart:
        safePlainString(
          full[
            "Professional Education Year Start"
          ]
        ),

      professionalEducationYearEnd:
        safePlainString(
          full[
            "Professional Education Year End"
          ]
        ),

      registrationCouncil:
        safePlainString(
          full["Registration Council"]
        ),

      registrationNo:
        safePlainString(
          full["Registration No"]
        ),

      OngoingStudy:
        safePlainString(
          full.OngoingStudy
        ),

      // ===================================================
      // SKILLS
      // ===================================================

      HomeAssistance:
        decryptHCAArray(
          homeAssistance
        ),

      professionalSkill:
        decryptHCAArray(
          professionalSkills
        ),

      HandledSkills:
        decryptHCAArray(
          handledSkills
        ),

      // ===================================================
      // PROFESSIONAL
      // ===================================================

      certifiedBy:
        safePlainString(
          full["Certified By"]
        ),

      professionalWork1:
        safePlainString(
          full["Professional Work 1"]
        ),

      professionalWork2:
        safePlainString(
          full["Professional Work 2"]
        ),

      experience:
        safePlainString(
          full.Experience
        ),

      // ===================================================
      // PHYSICAL INFORMATION
      // ===================================================

      height:
        safePlainString(full.Height),

      weight:
        safePlainString(full.Weight),

      hairColour:
        safePlainString(
          full["Hair Colour"]
        ),

      eyeColour:
        safePlainString(
          full["Eye Colour"]
        ),

      complexion:
        safePlainString(
          full.Complexion
        ),

      anyDeformity:
        safePlainString(
          full["Any Deformity"]
        ),

      moleBodyMark1:
        safePlainString(
          full["Mole/Body Mark 1"]
        ),

      moleBodyMark2:
        safePlainString(
          full["Mole/Body Mark 2"]
        ),

      // ===================================================
      // SIBLINGS
      // ===================================================

      SiblingsInfo:
        Array.isArray(full.SiblingsInfo)
          ? full.SiblingsInfo
          : [],

      // ===================================================
      // HEALTH
      // ===================================================

      reportPreviousHealthProblems:
        safePlainString(
          full[
            "Report Previous Health Problems"
          ]
        ),

      reportCurrentHealthProblems:
        safePlainString(
          full[
            "Report Current Health Problems"
          ]
        ),

      // ===================================================
      // REFERRAL
      // ===================================================

      referralSourceType:
        safePlainString(
          full.referralSourceType
        ),

      sourceOfReferral:
        safePlainString(
          full["Source of Referral"]
        ),

      dateOfReferral:
        safePlainString(
          full["Date of Referral"]
        ),

      // ===================================================
      // REFERENCE 1
      // ===================================================

      reference1Name:
        safePlainString(
          full["Reference 1 Name"]
        ),

      reference1Aadhar:
        safeDecryptHCA(
          full["Reference 1 Aadhar"]
        ),

      reference1Mobile:
        safeDecryptHCA(
          full["Reference 1 Mobile"]
        ),

      reference1Address:
        safePlainString(
          full["Reference 1 Address"]
        ),

      reference1Relationship:
        safePlainString(
          full[
            "Reference 1 Relationship"
          ]
        ),

      // ===================================================
      // REFERENCE 2
      // ===================================================

      reference2Name:
        safePlainString(
          full["Reference 2 Name"]
        ),

      reference2Aadhar:
        safeDecryptHCA(
          full["Reference 2 Aadhar"]
        ),

      reference2Mobile:
        safeDecryptHCA(
          full["Reference 2 Mobile"]
        ),

      reference2Address:
        safePlainString(
          full["Reference 2 Address"]
        ),

      // ===================================================
      // SERVICE
      // ===================================================

      serviceHours12hrs:
        Boolean(
          full["Service Hours 12hrs"]
        ),

      serviceHours24hrs:
        Boolean(
          full["Service Hours 24hrs"]
        ),

      preferredService:
        safePlainString(
          full["Preferred Service"]
        ),

      // ===================================================
      // PAYMENT
      // ===================================================

      PaymentforStaff:
        safePlainString(
          full.PaymentforStaff
        ),

      NotedDtaeForHike:
        safePlainString(
          full.NotedDtaeForHike
        ),

      BankAccountHolderName:
        safeDecryptHCA(
          full.BankAccountHolderName
        ),

      BankName:
        safePlainString(
          full.BankName
        ),

      PaymentService:
        safePlainString(
          full.PaymentService
        ),

      paymentBankAccountNumber:
        safeDecryptHCA(
          full[
            "Payment Bank Account Number"
          ]
        ),

      ifscCode:
        safeDecryptHCA(
          full["IFSC Code"]
        ).toUpperCase(),

      bankBranchAddress:
        safePlainString(
          full["Bank Branch Address"]
        ),

      Bankbranchname:
        safePlainString(
          full["Bank Branch Name"]
        ),

      Branchcity:
        safePlainString(
          full["Branch City"]
        ),

      Branchstate:
        safePlainString(
          full["Branch State"]
        ),

      Branchpincode:
        safePlainString(
          full["Branch Pincode"]
        ),

      // ===================================================
      // OTHER
      // ===================================================

      languages:
        safePlainString(
          full.Languages
        ),

      type:
        safePlainString(
          full.Type
        ),

      specialties:
        safePlainString(
          full.Specialties
        ),

      Remarks:
        safePlainString(
          full.Remarks
        ),

      DocumentSkipReason:
        safePlainString(
          full.DocumentSkipReason
        ),

      // ===================================================
      // DOCUMENTS
      //
      // CURRENT PostHCAFullRegistration SAVES:
      // AadharCard
      // PanCard
      // AccountPassBook
      // CertificateOne
      // CertificateTwo
      // BVR
      // HCPForm
      //
      // OLD DATA MAY CONTAIN:
      // AdharCard
      // CertificatOne
      // CertificatTwo
      // HCPform
      // =====================================================

      Documents: {
        ProfilePic:
          docs.ProfilePic ||
          full.ProfilePic ||
          "",

        AadharCard:
          aadharDocument,

        PanCard:
          docs.PanCard || "",

        AccountPassBook:
          docs.AccountPassBook || "",

        CertificateOne:
          certificateOne,

        CertificateTwo:
          certificateTwo,

        /*
         * Keep your frontend's old key too.
         * This makes both versions usable.
         */
        CertificatOne:
          certificateOne,

        CertificatTwo:
          certificateTwo,

        BVR:
          docs.BVR || "",

        HCPForm:
          hcpForm,

        HCPform:
          hcpForm,

        HealthCertificate:
          docs.HealthCertificate || "",

        ReferenceCertificate:
          docs.ReferenceCertificate || "",

        Other:
          docs.Other || "",

        VideoFile:
          docs.VideoFile || "",
      },
    };

  

    return result;
  } catch (error: any) {
    console.error(
      "GetHCACompleteInformation:",
      error
    );

    throw new Error(
      error?.message ||
        "Unable to load HCA information"
    );
  }
};


export const GetHCACEmailandContact = async (userId: string) => {
  try {
    if (!userId) return null;

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const complete = await db
      .collection("CompliteRegistrationInformation")
      .findOne(
        {
          "HCAComplitInformation.UserId": userId,
        },
        {
          projection: {
            _id: 0,
            "HCAComplitInformation.EmailId": 1,
              "HCAComplitInformation.Documents.ProfilePic": 1,
           
          },
        }
      );

    if (!complete?.HCAComplitInformation) {
      return null;
    }

    const full: any = complete.HCAComplitInformation;

    return {
      userId,
      email: safeDecryptHCA(full.EmailId),
      ProfilePic:full.Documents.ProfilePic

    };
  } catch (error: any) {
    console.error("GetHCACEmailandContact:", error);

    throw new Error(
      error?.message || "Unable to load HCA email, contact and BVR"
    );
  }
};


export const InserTimeSheet=async(ClientUserId:any,HCAUserId:any,Name:any,Email:any,Contact:any,ClientAdress:any,NameHCA:any,Contacthca:any,TimeSheetArray:any)=>{
  try{
       
const cluster=await clientPromise
const db=cluster.db("CurateInformation")
const collection=db.collection("TimeSheet")
const TimeSheetDataInsert=await collection.insertOne({
  ClientId:ClientUserId,
  HCAiD:HCAUserId,
  ClientName:Name,
  ClientEmail:Email,
  ClientContact:Contact,
  Adress:ClientAdress,
  HCAName:NameHCA,
  HCAContact:Contacthca,
  Attendence:TimeSheetArray
})
return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: TimeSheetDataInsert.insertedId.toString(),
    };
  }catch(e){

  }
}



export const TestInserTimeSheet = async (
  StartDate: any,
  EndDate: any,
  Status: any,
  location: any,
  clientPhone: any,
  clientName: any,
  patientName: any,
  patientPhone: any,
  referralName: any,
  hcpId: any,
  ClientId: any,
  hcpName: any,
  hcpPhone: any,
  hcpSource: any,
  provider: any,
  payTerms: any,
  cTotal: any,
  cPay: any,
  hcpTotal: any,
  hcpPay: any,
  Month: any,
  TimeSheetArray: any,
  UpdatedBy: any,
  invoice:any,
  Type:any,

) => {
  try {
   

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const TimeSheetData = {
      StartDate:StartDate,
      EndDate:EndDate,
      Status:Status,
      ClientId:ClientId,
      HCAId: hcpId,
      ClientName: clientName,
      patientName:patientName,
      patientPhone:patientPhone,
      ClientContact: clientPhone,
      Address: location,
      HCAName: hcpName,
      HCAContact: hcpPhone,
      referralName:referralName,
      hcpSource:hcpSource,
      provider:provider,
      payTerms:payTerms,
      cTotal:cTotal,
      cPay:cPay,
      hcpTotal:hcpTotal,
      hcpPay:hcpPay,
      Month:Month,
      Attendance: TimeSheetArray,
      UpdatedAt: new Date(),
      UpdatedBy: UpdatedBy,
      invoice:invoice,
      Type:Type,
      PDRStatus:false
    };

  const TimeSheetDataInsert=await collection.insertOne(TimeSheetData)

return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: TimeSheetDataInsert.insertedId.toString(),
    };
  } catch (error: any) {
    console.error("❌ Error inserting/updating timesheet:", error.message);
    return {
      success: false,
      message: "Error inserting/updating timesheet: " + error.message,
    };
  }
};

export const TestInsertTimeSheet = async (
  StartDate: any,
  EndDate: any,
  Status: any,
  location: any,
  clientPhone: any,
  clientName: any,
  patientName: any,
  patientPhone: any,
  referralName: any,
  hcpId: any,
  ClientId: any,
  hcpName: any,
  hcpPhone: any,
  hcpSource: any,
  provider: any,
  payTerms: any,
  cTotal: any,
  cPay: any,
  hcpTotal: any,
  hcpPay: any,
  Month: any,
  TimeSheetArray: any,
  UpdatedBy: any,
  invoice: any,
  Type: any,
  ServiceState: any
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("TimeSheet");


    const alreadyExists = await collection.findOne({
      ClientId: ClientId,
      HCAId: hcpId,
    });

    if (alreadyExists) {
      return {
        success: false,
        message: "Duplicate entry",
      };
    }

    const TimeSheetData = {
      StartDate,
      EndDate,
      Status,
      ClientId,
      HCAId: hcpId,
      ClientName: clientName,
      patientName,
      patientPhone,
      ClientContact: clientPhone,
      Address: location,
      HCAName: hcpName,
      HCAContact: hcpPhone,
      referralName,
      hcpSource,
      provider,
      payTerms,
      cTotal,
      cPay,
      hcpTotal,
      hcpPay,
      Month,
      Attendance: TimeSheetArray,
      UpdatedAt: new Date(),
      UpdatedBy,
      invoice,
      Type,
      PDRStatus: false,
  
ServiceState: ServiceState

    };

    const result = await collection.insertOne(TimeSheetData);

    return {
      success: true,
      message: "HCA Assigned Successfully, For More Information Check in Deployments",
      insertedId: result.insertedId.toString(),
    };

  } catch (error: any) {
    console.error("❌ Error inserting timesheet:", error.message);
    return {
      success: false,
      message: "Error inserting timesheet: " + error.message,
    };
  }
};


export const InsertDeployment = async (
  StartDate: any,
  EndDate: any,
  Status: any,
  location: any,
  clientPhone: any,
  clientName: any,
  patientName: any,
  patientPhone: any,
  referralName: any,
  hcpId: any,
  ClientId: any,
  hcpName: any,
  hcpPhone: any,
  hcpSource: any,
  provider: any,
  payTerms: any,
  cTotal: any,
  cPay: any,
  hcpTotal: any,
  hcpPay: any,
  Month: any,
  TimeSheetArray: any,
  UpdatedBy: any,
  invoice: any,
  Type: any,
  CareTakerPrice:any,
  ClientAttendece:any,
  ServiceState:any,
  ValidationData:any
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");
const isExists = await collection.findOne({
      ClientId,
      HCAId: hcpId,
      StartDate
    });

    if (isExists) {
      return {
        success: true,
        message: "Deployment already exists for this client and caretaker"
      };
    }
    const DeploymentData = {
      StartDate,
      EndDate,
      Status,
      ClientId,
      HCAId: hcpId,
      ClientName: clientName,
      patientName,
      patientPhone,
      ClientContact: clientPhone,
      Address: location,
      HCAName: hcpName,
      HCAContact: hcpPhone,
      referralName,
      hcpSource,
      provider,
      payTerms,
      cTotal,
      cPay,
      hcpTotal,
      hcpPay,
      Month,
      Attendance: TimeSheetArray,
      UpdatedBy,
      invoice,
      Type,
      CareTakerPrice,
      ClientAttendece,
      ServiceState,
      ValidationData,
      PDRStatus: true
    };

    const insertResult = await collection.insertOne(DeploymentData);

    return {
      success: true,
      message: "TimeSheet Succesfully Extended",
      insertedId: insertResult.insertedId.toString(),
    };
  } catch (error: any) {
    console.error("❌ Error inserting/updating timesheet:", error.message);
    return {
      success: false,
      message: "Error inserting/updating timesheet: " + error.message,
    };
  }
};



export const UpdatePdrStatus = async (UserId: any,hcpId:any) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("TimeSheet");

    const UpdateVerificationStatus = await Collection.updateOne(
      { ClientId: UserId,
        HCAId:hcpId
      },
      {
        $set: {
          PDRStatus: true,
        },
      },
      { upsert: true } 
    );

    return {
      success: true,
      message: "PDR Status updated Successfully.",
    };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
};

export const UpdateInvoice=async(invoiceInfo:any)=>{
  try{
const Cluster=await clientPromise
const Db=Cluster.db("CurateInformation")
const Collection=Db.collection("Invoices")
 const filter: any = {
      ClienId: invoiceInfo.ClienId,
      SeriviceStartDate: invoiceInfo.StartDate,
      ServiceEndDate: invoiceInfo.ServiceEndDate,
    };

    // Add HCAId only if available
    if (invoiceInfo.HCAId) {
      filter.HCA_Id = invoiceInfo.HCAId;
    }
  
const UpdateStatus=await Collection.updateOne(
 filter,{
  $set:{status:"Sent"}
}

)
 return {
      success: true,
      message: "Invoice Status updated Successfully.",
    };
  }catch(err:any){

  }
}

export const GetUserPDRInfo = async (UserId: any,hcaid:any) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("TimeSheet");

    const userPDR = await Collection.findOne({ ClientId: UserId,
HCAId:hcaid });

    if (!userPDR) {
      return { success: false, message: "No PDR Record Found" };
    }


    const safeDoc = JSON.parse(JSON.stringify(userPDR));

    return { success: true, data: safeDoc };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
};
export const GetUserPDRInfoinPreview = async (
  UserId: string,
  hcaid: string
) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("TimeSheet");

    const userPDR = await Collection.findOne(
      {
        ClientId: UserId,
        HCAId: hcaid,
      },
      {
        projection: {
          _id: 0,
          PDRStatus: 1,
        },
      }
    );

    if (!userPDR) {
      return {
        success: false,
        message: "No PDR Record Found",
      };
    }

    return {
      success: true,
      data: userPDR,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message,
    };
  }
};
export const GetPopUpUserPDRInfo = async (UserId: any,) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("TimeSheet");

    const userPDR = await Collection.findOne({ ClientId: UserId });

    if (!userPDR) {
      return { success: false, message: "No PDR Record Found" };
    }


    const safeDoc = JSON.parse(JSON.stringify(userPDR));

    return { success: true, data: safeDoc };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}



export const UpdateAttendence = async (
  hcpId: string,
  ImpMonth: any, 
  Status: {
    HCPAttendence: boolean;
    AdminAttendece: boolean;
  },
  ImpDate:any,
  UpdatedBy: string
) => {
  try {
  
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");


    const normalizeMonth = (month: string) => {
      const [year, m] = month.split("-");
      return `${year}-${(m)}`;
    };

    // const normalizedMonth = normalizeMonth(Month);


    const todayKey = new Date(ImpDate).toISOString().slice(0, 10);
 const normalizeMonthKey = (key: string) => {
      const [year, month] = key.split("-");
      return `${year}-${Number(month)}`; 
    };

    const normalizedImpMonth = normalizeMonthKey(ImpMonth);
   
    const deploy = await collection.findOne({
      HCAId: hcpId,
      Month: ImpMonth,
    });

    if (!deploy) {
      return {
        success: false,
        message: "❌ Deployment record not found.",
      };
    }

   
    const cleanedAttendance = Array.isArray(deploy.Attendance)
      ? deploy.Attendance.filter(
          (a: any) =>
            a &&
            typeof a === "object" &&
            a.AttendenceDate
        )
      : [];

   
    const alreadyMarked = cleanedAttendance.some(
      (a: any) =>
        new Date(a.AttendenceDate)
          .toISOString()
          .slice(0, 10) === todayKey
    );

    if (alreadyMarked) {
      return {
        success: false,
        message: "⚠️ Attendance already marked for today.",
      };
    }

  
    const attendanceEntry = {
      dateKey: todayKey,
      AttendenceDate: new Date(),
      HCPAttendence: Status.HCPAttendence,
      AdminAttendece: Status.AdminAttendece,
      UpdatedAt: new Date(),
      UpdatedBy: UpdatedBy || "",
    };

  
    await collection.updateOne(
      { _id: deploy._id },
      {
        $set: {
          Attendance: [...cleanedAttendance, attendanceEntry],
          UpdatedAt: new Date(),
          UpdatedBy: UpdatedBy || "",
        },
      }
    );

    return {
      success: true,
      message: `✅ Attendance marked Successfully on ${ImpDate}`,
    };
  } catch (error: any) {
    console.error("❌ Error updating attendance:", error);
    return {
      success: false,
      message: "Error updating attendance: " + error.message,
    };
  }
};







export const UpdateMultipleAttendance = async (
  hcpIds: string[],
  Month: string, 
  Status: {
    HCPAttendence: boolean;
    AdminAttendece: boolean;
  },
  UpdatedBy: string
) => {
  try {
  
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    
    const normalizeMonth = (month: string) => {
      const [year, m] = month.split("-");
      return `${year}-${Number(m)}`; 
    };

    const normalizedMonth = normalizeMonth(Month);

 
    const todayKey = new Date().toISOString().slice(0, 10);

    let skipped: string[] = [];
    let operations: any[] = [];

  
    for (const hcpId of hcpIds) {
 
      const deployments = await collection
        .find({ HCAId: hcpId, Month: normalizedMonth })
        .toArray();

 
      if (!deployments.length) {
        skipped.push(hcpId);
        continue;
      }

      for (const deploy of deployments) {
       
        const cleanedAttendance = Array.isArray(deploy.Attendance)
          ? deploy.Attendance.filter(
              (a: any) =>
                a &&
                typeof a === "object" &&
                a.AttendenceDate
            )
          : [];

       
        const alreadyMarked = cleanedAttendance.some(
          (a: any) =>
            new Date(a.AttendenceDate)
              .toISOString()
              .slice(0, 10) === todayKey
        );

       
        if (alreadyMarked) continue;

        
        const attendanceEntry = {
          dateKey: todayKey,
          AttendenceDate: new Date(),
          HCPAttendence: Status.HCPAttendence,
          AdminAttendece: Status.AdminAttendece,
          UpdatedAt: new Date(),
          UpdatedBy: UpdatedBy || "",
        };

        
        operations.push({
          updateOne: {
            filter: { _id: deploy._id },
            update: {
              $set: {
                Attendance: [...cleanedAttendance, attendanceEntry],
                UpdatedAt: new Date(),
                UpdatedBy: UpdatedBy || "",
              },
            },
          },
        });
      }
    }


    const result =
      operations.length > 0
        ? await collection.bulkWrite(operations)
        : null;

    return {
      success: true,
      updated: result?.modifiedCount || 0,
      skipped,
      message: `Attendance updated for ${
        result?.modifiedCount || 0
      } records`,
    };
  } catch (error: any) {
    console.error("❌ Error updating attendance:", error.message);
    return {
      success: false,
      message: error.message,
    };
  }
};







export const DeleteDeployMent=async(clientId:any,HCPId:any,ImpMonth:any)=>{

  try{
const Cluster= await clientPromise
const db=Cluster.db("CurateInformation")
const collection=db.collection("Deployment")
const DeleteResult=await collection.deleteOne({ClientId:clientId,
HCAId:HCPId,
Month:ImpMonth})


   if (DeleteResult.deletedCount > 0) {
      return {
        success: true,
        message: `${DeleteResult.deletedCount} timesheet(s) deleted Successfully.`,
      };
    } else {
      return {
        success: false,
        message: "No timesheets found with the given ClientId.",
      };
    }
  }catch(err:any){
  console.error("DeleteTimeSheetByClientId Error:", err);
    return {
      success: false,
      message: "An error occurred while deleting the timesheet(s).",
    };
  }

}
export const InserTerminationData=async(ClientUserId:any,HCAUserId:any,HCA_Name:any,Name:any,Email:any,Contact:any,ClientAdress:any,Contacthca:any,TimeSheetArray:any,ClientAttendece:any,TerminatedTimeSheet:any,ImpState:any,OTPValidations:any,ImpMonth:any,ServiceCharge:any,StartDate:any,EndDate:any)=>{
  try{
const cluster=await clientPromise
const db=cluster.db("CurateInformation")
const collection=db.collection("Termination")
const TimeSheetDataInsert=await collection.insertOne({
  ClientId:ClientUserId,
  HCAid:HCAUserId,
  HCAName:HCA_Name,
  ClientName:Name,
  ClientEmail:Email,
  ClientContact:Contact,
  Adress:ClientAdress,
  HCAContact:Contacthca,
  Attendence:TerminatedTimeSheet,
  ClientAttendance:ClientAttendece,
  StartDate:StartDate,
  ServiceCharge:ServiceCharge,
   EndDate:EndDate,
   
  TerminationDate:new Date().toLocaleDateString("en-IN"),
  ServiceState: ImpState,
 
  OTPValidations:OTPValidations,
  Month:ImpMonth

})
return {
      success: true,
      message: "You registered Successfully with Curate Digital AI",
      insertedId: TimeSheetDataInsert.insertedId.toString(),
    };
  }catch(e){

  }
}
export const GetTimeSheetInfo=async()=>{
  try{
const cluster=await clientPromise
const db=cluster.db("CurateInformation")
const collection=db.collection("TimeSheet")
const TimeSheetInfoData=await collection.find().toArray()

const safeUsers = TimeSheetInfoData.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));
return safeUsers
  }catch(e){

  }
}

export const GetTimeSheetInfoforPdr = async (
  SearchMonth?: string,
  SearchYear?: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("TimeSheet");

    const filter: any = {};

    if (SearchMonth && SearchYear) {
      filter.Month = `${SearchYear}-${Number(SearchMonth)}`;
    } else if (SearchYear) {
      filter.Month = { $regex: `^${SearchYear}-` };
    } else if (SearchMonth) {
      filter.Month = { $regex: `-${Number(SearchMonth)}$` };
    }

    const TimeSheetInfoData = await collection.find(filter).toArray();

    return TimeSheetInfoData.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
};

export const ClearClientTimeSheetInfo=async(ImpClientId:any,ImpHCAId:any)=>{
  try{
const cluster=await clientPromise
const db=cluster.db("CurateInformation")
const collection=db.collection("TimeSheet")
const TimeSheetInfoData=await collection.deleteOne({
  
ClientId:ImpClientId,

HCAId:ImpHCAId
})
   if (TimeSheetInfoData.deletedCount === 0) {
      return {
        success: false,
        message: "Client not found for this month",
      }
    }

    return {
      success: true,
      message: "Client Prviouse Information deleted Successfully",
    }

  }catch(e){

  }
}

export const GetDeploymentInfo = async (
  projection?: any
) => {
  try {
    console.time("Mongo Connection");

    const cluster = await clientPromise;

    console.timeEnd("Mongo Connection");

    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    console.time("Create Cursor");

    const cursor = collection
      .find({})
      .project(projection || {});

   

    const TimeSheetInfoData = await cursor.toArray();

  

    if (TimeSheetInfoData.length > 0) {
   
    }

    console.time("Map Records");

    const Result = TimeSheetInfoData.map((user: any) => ({
      ...user,
      _id: user._id?.toString(),
    }));

    console.timeEnd("Map Records");

    console.time("JSON Serialize");

    JSON.stringify(Result);

    console.timeEnd("JSON Serialize");

    return Result;
  } catch (e) {
    console.error("GetDeploymentInfo Error:", e);
    return [];
  }
};

export const GetDeploymentInfoinPreview = async (): Promise<number> => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const totalLength = await collection.countDocuments({});

    return totalLength;
  } catch (error) {
    console.error("GetDeploymentInfo Error:", error);
    return 0;
  }
};

export const GetDeploymentInfoforMissingAttendece = async (
  monthKey?: string
) => {
  try {
    console.time("Mongo Connection");

    const cluster = await clientPromise;

    console.timeEnd("Mongo Connection");

    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");



    const TimeSheetInfoData = await collection
      .find(
       
           { Month: monthKey } 
        
      )
      .toArray();

   

    if (TimeSheetInfoData.length > 0) {
      
    }

 

    const Result = TimeSheetInfoData.map((user: any) => ({
      ...user,
      _id: user._id?.toString(),
    }));


 

    JSON.stringify(Result);

    console.timeEnd("JSON Serialize");

    return Result;
  } catch (e) {
    console.error("GetDeploymentInfo Error:", e);
    return [];
  }
};

export const UpdateClientTimeSheet = async (
  ImpClientId: any,
  ImpHCPId:any,
  ImpDate: any,
  ImpData: any
) => {
  try {
    const cluster = await clientPromise
    const db = cluster.db("CurateInformation")
    const collection = db.collection("Deployment")

    const date = new Date(ImpDate)
    const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`

    const result = await collection.updateOne(
      {
        ClientId: ImpClientId,
        HCAId:ImpHCPId,
        Month: ImpDate
      },
      {
        $set: {
          CareTakerPrice: ImpData?.CareTakerPrice ?? "",
          StartDate: ImpData?.startDate ?? "",
          EndDate: ImpData?.endDate ?? "",
          ClientName: ImpData?.clientName ?? "",
          patientName: ImpData?.patientName ?? "",
          HCAName: ImpData?.hcpName ?? "",
          referralName: ImpData?.referralName ?? "",
          hcpSource: ImpData?.hcpSource ?? "",
          invoice: ImpData?.invoice ?? "",
          Month: monthKey
        }
      },
      {
        upsert: true   // ⭐ prevents duplicate logic problems
      }
    )

    return {
      success: true,
      message:
        result.upsertedCount > 0
          ? "New Month Created"
          : result.modifiedCount === 0
          ? "No changes made"
          : "Client TimeSheet updated Successfully"
    }
  } catch (e) {
    console.error("UpdateClientTimeSheet Error:", e)
    return {
      success: false,
      message: "Update failed"
    }
  }
}


export const DeleteClientFromDeolyment = async (
  ImpClientId: any,
  ImpHCPId:any,
  ImpDate: any
) => {
  try {
    const cluster = await clientPromise
    const db = cluster.db("CurateInformation")
    const collection = db.collection("Deployment")

 

    const result = await collection.deleteOne({
      ClientId: ImpClientId,
      HCAId:ImpHCPId,
      Month: ImpDate
    })

    if (result.deletedCount === 0) {
      return {
        success: false,
        message: "Client not found for this month",
      }
    }

    return {
      success: true,
      message: "Client deleted Successfully",
    }
  } catch (e) {
   
    return {
      success: false,
      message: "Something went wrong while deleting",
    }
  }
}



export const GetReplacementInfo=async()=>{
  try{
const cluster=await clientPromise
const db=cluster.db("CurateInformation")
const collection=db.collection("Replacement")
const TimeSheetInfoData=await collection.find().toArray()

const safeUsers = TimeSheetInfoData.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));
return safeUsers
  }catch(e){

  }
}

export const GetReasonsInfoInfo=async()=>{
  try{
const cluster=await clientPromise
const db=cluster.db("CurateInformation")
const collection=db.collection("TerminationandReplacementReasons")
const TimeSheetInfoData=await collection.find().toArray()

const safeUsers = TimeSheetInfoData.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));
return safeUsers
  }catch(e){

  }
}
export const UpdateReplacmentData = async (
  Available_HCP: any,
  Exsting_HCP: any,
  UpdatedBy: any,
   ReplacementDate:any,
      ReplacementTime:any,
      ImpClientId:any,
      ImpMonth:any,
      ImpClientName:any,
      ImpHCA_Name:any,
      ImpStartDate:any,
      OTPValidationInfo:any,
      ImpReplacementInformation:any
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const deploymentCollection = db.collection("Deployment");
    const replacementCollection = db.collection("Replacement");
      const InvoiceCollection = db.collection("Invoices");

  
    const existingInfo: any = await deploymentCollection.findOne({
      
      ClientId:ImpClientId,
      HCAId: Exsting_HCP.HCA_Id,
      Month:ImpMonth
    });

    if (existingInfo && existingInfo._id) {
    delete existingInfo._id;
   
}


  const [hours, minutes] = (ReplacementTime || "00:00")
  .split(":")
  .map(Number);

const totalMinutes = hours * 60 + minutes;

const ELEVEN_THIRTY = 11 * 60 + 30; // 11:30
const THREE_PM = 15 * 60; // 15:00

// Old HCA (Replacement Record)
const attendanceEntry = {
  dateKey: new Date(ReplacementDate).toISOString().split("T")[0],
  AttendenceDate: new Date(ReplacementDate),

  // Before 11:30 -> Absent
  // 11:30 - 2:59 -> Half Day
  // 3:00 onwards -> Present
  HCPAttendence: totalMinutes >= ELEVEN_THIRTY,

  AdminAttendece: totalMinutes >= THREE_PM,

  UpdatedAt: new Date(ReplacementDate),
  UpdatedBy: UpdatedBy || "",
  Replacement: true,
};

// New HCA (Deployment)
    const newHCAAttendance = {
      dateKey: new Date(ReplacementDate).toISOString().split("T")[0],
      AttendenceDate: new Date(ReplacementDate),

      // Before 3:00 -> Present/Half Day
      // 3:00 onwards -> Absent
      HCPAttendence: totalMinutes < THREE_PM,

      // Before 11:30 -> Present
      // 11:30 - 2:59 -> Half Day
      // 3:00 onwards -> Absent
      AdminAttendece: totalMinutes < ELEVEN_THIRTY,
      Client_Id: ImpClientId,
      Client_Name: ImpClientName,
      HCA_Id: Available_HCP?.userId,
      HCA_Name: Available_HCP?.FirstName,

      UpdatedAt: new Date(ReplacementDate),
      UpdatedBy: UpdatedBy || "",
    };
      const ClientattendanceEntry = {
        dateKey: new Date(ReplacementDate).toISOString().split("T")[0],
        AttendanceDate: new Date(ReplacementDate),
        Client_Id: ImpClientId,
        Client_Name: ImpClientName,
        HCA_Id: Available_HCP?.userId,
        HCA_Name: Available_HCP?.FirstName,
        Status: "Present",
        AdminAttendance: true,
        CreatedAt: new Date(),
        UpdatedAt: new Date(),
        UpdatedBy: UpdatedBy || "Admin",
      };

   
    // const updatedAttendance = Array.isArray(existingInfo.Attendance)
    //   ? [...existingInfo.Attendance, attendanceEntry]
    //   : [attendanceEntry];


// const updatedAttendance = Array.isArray(existingInfo.Attendance)
//   ? (() => {
//       const attendance = [...existingInfo.Attendance];

//       const index = attendance.findIndex((item) => {
//         const itemDate =
//           item.dateKey ||
//           new Date(item.AttendenceDate).toISOString().split("T")[0];

//         return itemDate === attendanceEntry.dateKey;
//       });

//       if (index !== -1) {
//         // Update existing attendance for the same date
//         attendance[index] = {
//           ...attendance[index],
//           ...attendanceEntry,
//         };
//       } else {
//         // Add new attendance
//         attendance.push(attendanceEntry);
//       }

//       return attendance;
//     })()
//   : [attendanceEntry];
const updatedAttendance = Array.isArray(existingInfo.Attendance)
  ? (() => {
      // Keep only attendance up to the current dateKey
      const attendance = existingInfo.Attendance.filter((item:any) => {
        const itemDate =
          item.dateKey ||
          new Date(item.AttendenceDate).toISOString().split("T")[0];

        return itemDate <= attendanceEntry.dateKey;
      });

      const index = attendance.findIndex((item:any) => {
        const itemDate =
          item.dateKey ||
          new Date(item.AttendenceDate).toISOString().split("T")[0];

        return itemDate === attendanceEntry.dateKey;
      });

      if (index !== -1) {
        // Update existing attendance for the same date
        attendance[index] = {
          ...attendance[index],
          ...attendanceEntry,
        };
      } else {
        // Add new attendance
        attendance.push(attendanceEntry);
      }

      return attendance;
    })()
  : [attendanceEntry];
   
    const replacementData = {
      ...existingInfo,
      Attendance: updatedAttendance,   
      ReplacedAt: new Date(),
      NewHCAId: Available_HCP?.userId,
      NewHCAName: Available_HCP?.FirstName,
      NewHCAContact: Available_HCP?.Contact,
      ReplacementDate:ReplacementDate,
      ReplacementTime:ReplacementTime,
      OTPValidationInfo:OTPValidationInfo,
      ReplacementInformation:ImpReplacementInformation,
      Month:ImpMonth
    };

    await replacementCollection.insertOne(replacementData);

   
    const UpdateReplasementInfo = await deploymentCollection.updateOne(
      { HCAId: Exsting_HCP.HCA_Id,
        ClientId:ImpClientId,
        Month:Exsting_HCP.Month
       },
      {
        $set: {
          HCAId: Available_HCP.userId,
          HCAName: Available_HCP.FirstName,
          HCAContact: Available_HCP.Contact,
          ReplacementDate: new Date(ReplacementDate).toISOString().split("T")[0],
          // CareTakerPrice:Available_HCP.CareTakerPrice,
          Replacement:true,
          Status:"Active",
          Attendance:[newHCAAttendance],
          // ClientAttendance:[ClientattendanceEntry]
        // },$push: {
        // Attendance: attendanceEntry   
      } as any
      }
    );

      
    const UpdateInvoice= await InvoiceCollection.updateOne(
      { 
        HCA_Id: Exsting_HCP.HCA_Id,
        ClienId:ImpClientId,
        SeriviceStartDate:ImpStartDate
       },
      {
        $set: {
             HCA_Id: Available_HCP.userId,
         HCA_Name: Available_HCP.FirstName,
       
         
      } as any
      }
    );

    if (UpdateInvoice.matchedCount === 0) {
      return { success: false, message: "Update failed, no match found" };
    }
    if (UpdateReplasementInfo.matchedCount === 0) {
      return { success: false, message: "Update failed, no match found" };
    }

    return {
      success: true,
      message: "Replacement updated Successfully",
      update: UpdateReplasementInfo
    };

  } catch (err: any) {
    console.error("Error updating replacement:", err);
    return { success: false, message: "Error occurred", error: err };
  }
};




export const UpdateReason = async (
  Available_HCP: any,
  Exsting_HCP: any,
  selectedReason: any,
  otherReason: any,
   ReplacementDate:any,
      ReplacementTime:any,
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const replacementCollection = db.collection("TerminationandReplacementReasons");
  const ReasonData = {
  ExistingHCP: Exsting_HCP,
  AvailableHCP: Available_HCP,
  Reason: selectedReason,
  EnterdReason: otherReason,
  ReplacementDate:ReplacementDate,
      ReplacementTime:ReplacementTime,
};

    await replacementCollection.insertOne(ReasonData);

    return {
      success: true,
      message: "Replacement updated Successfully",

    };

  } catch (err: any) {
    console.error("Error updating replacement:", err);
    return { success: false, message: "Error occurred", error: err };
  }
};

export const PostReason = async (
  Available_HCP: any,
  Exsting_HCP: any,
  selectedReason: any,
  otherReason: any,
   ReplacementDate:any,
      ReplacementTime:any,
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const replacementCollection = db.collection("TerminationandReplacementReasons");
  const ReasonData = {
  HCA_id: Exsting_HCP,
  Client_Id: Available_HCP,
  Reason: selectedReason,
  EnterdReason: otherReason,
  ReplacementDate:ReplacementDate,
      ReplacementTime:ReplacementTime,
};

    await replacementCollection.insertOne(ReasonData);

    return {
      success: true,
      message: "Replacement updated Successfully",

    };

  } catch (err: any) {
    console.error("Error updating replacement:", err);
    return { success: false, message: "Error occurred", error: err };
  }
};



 export const UpdateAllPendingAttendance = async (selectedYear:any, selectedMonth:any,UpdatedBy:any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const monthKey = `${selectedYear}-${selectedMonth}`;

    const records = await collection.find({ Month: monthKey }).toArray();

    if (!records || records.length === 0) {
      return { success: false, message: "No records found for this month." };
    }

    let totalUpdates = 0;

    for (let record of records) {
      if (!record.Attendance) continue;

      let updated = false;

      const newAttendance = record.Attendance.map((att:any) => {
        if (att.HCPAttendence === true && att.AdminAttendece === false) {
          updated = true;
          totalUpdates++;

          return {
            ...att,
            AdminAttendece: true,
            UpdatedAt: new Date(),
            UpdatedBy: "Admin",
          };
        }

        return att;
      });

      // If no pending attendance in this record → skip
      if (!updated) continue;

      await collection.updateOne(
        { _id: record._id },
        { $set: { Attendance: newAttendance } }
      );
    }

    return {
      success: true,
      message: `${totalUpdates} pending attendance entries updated.`,
    };
  } catch (error) {
    console.error("❌ Error updating attendance:", error);
    return { success: false, message: "Error occurred.", error };
  }
};
export const UpdatehcpDailyAttendce = async (
  selectedYear: string | number,
  selectedMonth: string | number,
  selectedDate: string,
  UpdatedBy: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const monthKey = `${selectedYear}-${Number(selectedMonth)}`;

    const dateObj = new Date(selectedDate);
    const selectedDateKey = dateObj.toISOString().slice(0, 10);

    const records = await collection.find({ Month: monthKey }).toArray();

    if (!records.length) {
      return {
        success: false,
        message: "No records found for this month.",
      };
    }

    const operations: any[] = [];

    // for (const record of records) {
    //   const cleanedAttendance = Array.isArray(record.Attendance)
    //     ? record.Attendance.filter((a: any) => a && typeof a === "object")
    //     : [];

    //   const alreadyMarked = cleanedAttendance.some((a: any) => {
    //     if (a?.dateKey) {
    //       return a.dateKey === selectedDateKey;
    //     }
    //     if (a?.AttendenceDate) {
    //       const key = new Date(a.AttendenceDate).toISOString().slice(0, 10);
    //       return key === selectedDateKey;
    //     }
    //     return false;
    //   });

    //   if (alreadyMarked) continue;

    //   const attendanceEntry = {
    //     dateKey: selectedDateKey,
    //     AttendenceDate: dateObj,
    //     HCPAttendence: true,
    //     AdminAttendece: true,
    //     CreatedAt: new Date(),
    //     UpdatedAt: new Date(),
    //     UpdatedBy: "Admin",
    //   };

    //   operations.push({
    //     updateOne: {
    //       filter: { _id: record._id },
    //       update: {
    //         $push: { Attendance: attendanceEntry },
    //         $set: {
    //           UpdatedAt: new Date(),
    //           UpdatedBy: "Admin",
    //         },
    //       },
    //     },
    //   });
    // }
for (const record of records) {


  if (record.Status === "Freeze") {
    continue;
  }

  const cleanedAttendance = Array.isArray(record.Attendance)
    ? record.Attendance.filter((a: any) => a && typeof a === "object")
    : [];


  const alreadyMarked = cleanedAttendance.some((a: any) => {
    if (a?.dateKey) {
      return a.dateKey === selectedDateKey;
    }

    if (a?.AttendenceDate) {
      const key = new Date(a.AttendenceDate).toISOString().slice(0, 10);
      return key === selectedDateKey;
    }

    return false;
  });

  if (alreadyMarked) continue;

const attendanceEntry = {
  dateKey: selectedDateKey,
  AttendenceDate: dateObj,
  HCPAttendence: true,
  AdminAttendece: true,

  Client_Id: record.ClientId,
  Client_Name: record.ClientName,
  HCA_Id: record.HCAId,
  HCA_Name: record.HCAName,

  CreatedAt: new Date(),
  UpdatedAt: new Date(),
  UpdatedBy: UpdatedBy || "Admin",
};

  operations.push({
    updateOne: {
      filter: { _id: record._id },
      update: {
        $push: { Attendance: attendanceEntry },
        $set: {
          UpdatedAt: new Date(),
          UpdatedBy: UpdatedBy || "Admin",
        },
      },
    },
  });
}
    const result =
      operations.length > 0
        ? await collection.bulkWrite(operations)
        : null;

    return {
      success: true,
      updated: result?.modifiedCount || 0,
      message: `${result?.modifiedCount || 0} attendance records updated.`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: "Error occurred while updating attendance.",
      error: error.message,
    };
  }
};
import { ObjectId } from "mongodb";

type AttendanceUpdateRequest = {
  Client_Id: string;
  HCA_Id: string;
  Client_Name: string;
  HCA_Name?: string;
  date: string | Date;
  status: any;
};

type UpdateResponse = {
  success: boolean;
  summary: {
    totalRequested: number;
    updatedCount: number;
    missingDeploymentCount: number;
    attendanceNotFoundCount: number;
  };
  details: {
    updatedClients: string[];
    missingDeploymentClients: string[];
    attendanceNotFoundClients: string[];
  };
  message: string;
  error?: string;
};

const getDateKey = (date: string | Date): string => {
  const d = new Date(date);

  if (Number.isNaN(d.getTime())) {
    throw new Error("Invalid attendance date");
  }

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const UpdateClientAttendanceStatus = async (
  selectedYear: string | number,
  selectedMonth: string | number,
  attendanceInfo: AttendanceUpdateRequest[],
  logInUser: string,
  reason: string
): Promise<UpdateResponse> => {
  try {
    if (!attendanceInfo?.length) {
      return {
        success: false,
        summary: {
          totalRequested: 0,
          updatedCount: 0,
          missingDeploymentCount: 0,
          attendanceNotFoundCount: 0,
        },
        details: {
          updatedClients: [],
          missingDeploymentClients: [],
          attendanceNotFoundClients: [],
        },
        message: "No attendance data received.",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const monthKey = `${selectedYear}-${Number(selectedMonth)}`;

    const bulkOperations: any[] = [];
    const updatedClients: string[] = [];
    const missingDeploymentClients: string[] = [];
    const attendanceNotFoundClients: string[] = [];

    for (const attendance of attendanceInfo) {
      const matchedRecord = await collection.findOne({
        Month: monthKey,
        Status: { $ne: "Freeze" },
        ClientId: attendance.Client_Id,
        HCAId: attendance.HCA_Id,
      });

      if (!matchedRecord) {
        missingDeploymentClients.push(attendance.Client_Name);
        continue;
      }

      const selectedDateKey = getDateKey(attendance.date);

      const normalizedStatus =
        typeof attendance.status === "object" &&
        attendance.status !== null &&
        "status" in attendance.status
          ? attendance.status.status
          : attendance.status;

      const existingAttendance = Array.isArray(
        matchedRecord.ClientAttendance
      )
        ? matchedRecord.ClientAttendance.find((entry: any) => {
            const entryDateKey =
              entry?.dateKey ||
              (entry?.AttendanceDate
                ? getDateKey(entry.AttendanceDate)
                : null);

            return (
              entryDateKey === selectedDateKey &&
              String(entry.Client_Id).trim() ===
                String(attendance.Client_Id).trim() &&
              String(entry.HCA_Id).trim() ===
                String(attendance.HCA_Id).trim()
            );
          })
        : null;

      if (!existingAttendance) {
        bulkOperations.push({
          updateOne: {
            filter: {
              _id: new ObjectId(matchedRecord._id),
            },
            update: {
              $push: {
                ClientAttendance: {
                  dateKey: selectedDateKey,
                  AttendanceDate: new Date(attendance.date),
                  Client_Id: attendance.Client_Id,
                  Client_Name: attendance.Client_Name,
                  HCA_Id: attendance.HCA_Id,
                  HCA_Name: attendance.HCA_Name,
                  Status: normalizedStatus,
                  AdminAttendance: true,
                  CreatedAt: new Date(),
                  UpdatedAt: new Date(),
                  UpdatedBy: logInUser || "Admin",
                  Reason:
                    normalizedStatus !== "Present" ? reason : "",
                },
              },
              $set: {
                UpdatedAt: new Date(),
                UpdatedBy: logInUser || "Admin",
              },
            },
          },
        });

        updatedClients.push(attendance.Client_Name);
        continue;
      }

      bulkOperations.push({
        updateOne: {
          filter: {
            _id: new ObjectId(matchedRecord._id),
          },
          update: {
            $set: {
              "ClientAttendance.$[elem].Status": normalizedStatus,
              "ClientAttendance.$[elem].UpdatedAt": new Date(),
              "ClientAttendance.$[elem].UpdatedBy":
                logInUser || "Admin",
              "ClientAttendance.$[elem].Reason":
                normalizedStatus !== "Present" ? reason : "",
              UpdatedAt: new Date(),
              UpdatedBy: logInUser || "Admin",
            },
          },
          arrayFilters: [
            {
              "elem.dateKey": selectedDateKey,
              "elem.Client_Id": attendance.Client_Id,
              "elem.HCA_Id": attendance.HCA_Id,
            },
          ],
        },
      });

      updatedClients.push(attendance.Client_Name);
    }

    if (bulkOperations.length > 0) {
      const bulkResult = await collection.bulkWrite(
        bulkOperations,
        {
          ordered: false,
        }
      );

      return {
        success: bulkResult.modifiedCount > 0,
        summary: {
          totalRequested: attendanceInfo.length,
          updatedCount: bulkResult.modifiedCount,
          missingDeploymentCount:
            missingDeploymentClients.length,
          attendanceNotFoundCount:
            attendanceNotFoundClients.length,
        },
        details: {
          updatedClients,
          missingDeploymentClients,
          attendanceNotFoundClients,
        },
        message:
          bulkResult.modifiedCount > 0
            ? "Attendance status updated Successfully."
            : "No attendance records were updated.",
      };
    }

    return {
      success: false,
      summary: {
        totalRequested: attendanceInfo.length,
        updatedCount: 0,
        missingDeploymentCount:
          missingDeploymentClients.length,
        attendanceNotFoundCount:
          attendanceNotFoundClients.length,
      },
      details: {
        updatedClients: [],
        missingDeploymentClients,
        attendanceNotFoundClients,
      },
      message: "No attendance records were updated.",
    };
  } catch (error: any) {
    return {
      success: false,
      summary: {
        totalRequested: attendanceInfo?.length || 0,
        updatedCount: 0,
        missingDeploymentCount: 0,
        attendanceNotFoundCount: 0,
      },
      details: {
        updatedClients: [],
        missingDeploymentClients: [],
        attendanceNotFoundClients: [],
      },
      message: "An error occurred while updating attendance status.",
      error: error?.message || "Unknown error",
    };
  }
};
// export const UpdateClientDailyAttendance = async (
//   selectedYear: string | number,
//   selectedMonth: string | number,
//   attendanceInfo: any[],
//   LogInUser: string
// ) => {
//   try {
//     const cluster = await clientPromise;
//     const db = cluster.db("CurateInformation");
//     const collection = db.collection("Deployment");

//     const monthKey = `${selectedYear}-${Number(selectedMonth)}`;



//     if (!attendanceInfo?.length) {
//       return {
//         success: false,
//         summary: {
//           totalRequested: 0,
//           updatedCount: 0,
//           alreadyMarkedCount: 0,
//           missingDeploymentCount: 0,
//         },
//         details: {
//           updatedClients: [],
//           alreadyMarkedClients: [],
//           missingDeploymentClients: [],
//         },
//         message: "No attendance data was received for processing.",
//       };
//     }

//     const records = await collection
//       .find({
//         Month: monthKey,
//         Status: { $ne: "Freeze" },
//       })
//       .toArray();

//   

//     if (!records.length) {
//       return {
//         success: false,
//         summary: {
//           totalRequested: attendanceInfo.length,
//           updatedCount: 0,
//           alreadyMarkedCount: 0,
//           missingDeploymentCount: attendanceInfo.length,
//         },
//         details: {
//           updatedClients: [],
//           alreadyMarkedClients: [],
//           missingDeploymentClients: attendanceInfo.map(
//             (item) => item.Client_Name
//           ),
//         },
//         message: "No active deployment records were found for the selected month.",
//       };
//     }

//     const operations: any[] = [];
//     const updatedClients: string[] = [];
//     const alreadyMarkedClients: string[] = [];
//     const missingDeploymentClients: string[] = [];

//     for (const attendance of attendanceInfo) {
//      

//       const matchedRecord = records.find(
//         (record: any) =>
//           record.ClientId === attendance.Client_Id &&
//           record.HCAId === attendance.HCA_Id
//       );


//       if (!matchedRecord) {
//         missingDeploymentClients.push(attendance.Client_Name);
//         continue;
//       }

//       const dateObj = new Date(attendance.date);
//       const selectedDateKey = dateObj.toISOString().slice(0, 10);

//  

//       const cleanedAttendance = Array.isArray(matchedRecord.ClientAttendance)
//         ? matchedRecord.ClientAttendance.filter(
//             (a: any) => a && typeof a === "object"
//           )
//         : [];

//       

//       const alreadyMarked = cleanedAttendance.some((a: any) => {
//         const attendanceDate =
//           a?.AttendanceDate ||
//           a?.AttendenceDate;

//         const attendanceDateKey =
//           a?.dateKey ||
//           (attendanceDate
//             ? new Date(attendanceDate).toISOString().slice(0, 10)
//             : null);

//         if (!attendanceDateKey) return false;

//         return attendanceDateKey === selectedDateKey;
//       });

//

//       if (alreadyMarked) {
//         alreadyMarkedClients.push(attendance.Client_Name);
//         continue;
//       }

//       const attendanceEntry = {
//         dateKey: selectedDateKey,
//         AttendanceDate: dateObj,
//         Client_Id: attendance.Client_Id,
//         Client_Name: attendance.Client_Name,
//         HCA_Id: attendance.HCA_Id,
//         HCA_Name: attendance.HCA_Name,
//         Status: attendance.status,
//         AdminAttendance: true,
//         CreatedAt: new Date(),
//         UpdatedAt: new Date(),
//         UpdatedBy: LogInUser || "Admin",
//       };

// 

//       operations.push({
//         updateOne: {
//           filter: { _id: matchedRecord._id },
//           update: {
//             $push: {
//               ClientAttendance: attendanceEntry,
//             },
//             $set: {
//               UpdatedAt: new Date(),
//               UpdatedBy: "Admin",
//             },
//           },
//         },
//       });

//       updatedClients.push(attendance.Client_Name);
//     }

//   

//     if (operations.length > 0) {
//       const bulkResult = await collection.bulkWrite(operations);
//    
//     }

//     const summary = {
//       totalRequested: attendanceInfo.length,
//       updatedCount: updatedClients.length,
//       alreadyMarkedCount: alreadyMarkedClients.length,
//       missingDeploymentCount: missingDeploymentClients.length,
//     };

//     const details = {
//       updatedClients,
//       alreadyMarkedClients,
//       missingDeploymentClients,
//     };


//     if (
//       updatedClients.length === 0 &&
//       alreadyMarkedClients.length === 1 &&
//       attendanceInfo.length === 1
//     ) {
//       return {
//         success: false,
//         summary,
//         details,
//         message: "Attendance has already been marked for this client.",
//       };
//     }

//     if (
//       updatedClients.length === 0 &&
//       missingDeploymentClients.length === 1 &&
//       attendanceInfo.length === 1
//     ) {
//       return {
//         success: false,
//         summary,
//         details,
//         message: "No deployment record found for this client.",
//       };
//     }

//     if (
//       updatedClients.length === 1 &&
//       attendanceInfo.length === 1
//     ) {
//       return {
//         success: true,
//         summary,
//         details,
//         message: "Attendance marked successfully for the client.",
//       };
//     }

//     if (
//       updatedClients.length === attendanceInfo.length
//     ) {
//       return {
//         success: true,
//         summary,
//         details,
//         message: "Attendance was marked successfully for all selected clients.",
//       };
//     }

//     if (
//       updatedClients.length === 0 &&
//       alreadyMarkedClients.length === attendanceInfo.length
//     ) {
//       return {
//         success: false,
//         summary,
//         details,
//         message: "Attendance was already marked for all selected clients.",
//       };
//     }

//     if (
//       updatedClients.length === 0 &&
//       missingDeploymentClients.length === attendanceInfo.length
//     ) {
//       return {
//         success: false,
//         summary,
//         details,
//         message: "No deployment records were found for the selected clients.",
//       };
//     }

//     if (updatedClients.length === 0) {
//       return {
//         success: false,
//         summary,
//         details,
//         message: "No attendance records were updated.",
//       };
//     }

//     return {
//       success: true,
//       summary,
//       details,
//       message: "Attendance processing completed with partial success.",
//     };
//   } catch (error: any) {
//     console.error("UpdateClientDailyAttendance Error:", error);

//     return {
//       success: false,
//       summary: {
//         totalRequested: attendanceInfo?.length || 0,
//         updatedCount: 0,
//         alreadyMarkedCount: 0,
//         missingDeploymentCount: 0,
//       },
//       details: {
//         updatedClients: [],
//         alreadyMarkedClients: [],
//         missingDeploymentClients: [],
//       },
//       message:
//         "An error occurred while updating client attendance. Please try again later.",
//       error: error.message,
//     };
//   }
// };
export const UpdateClientDailyAttendance = async (
  selectedYear: string | number,
  selectedMonth: string | number,
  attendanceInfo: any[],
  LogInUser: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const monthKey = `${selectedYear}-${Number(selectedMonth)}`;

    if (!attendanceInfo?.length) {
      return {
        success: false,
        summary: {
          totalRequested: 0,
          updatedCount: 0,
          alreadyMarkedCount: 0,
          missingDeploymentCount: 0,
        },
        details: {
          updatedClients: [],
          alreadyMarkedClients: [],
          missingDeploymentClients: [],
        },
        message: "No attendance data was received for processing.",
      };
    }

    const records = await collection
      .find({
        Month: monthKey,
        Status: { $ne: "Freeze" },
      })
      .toArray();

    if (!records.length) {
      return {
        success: false,
        summary: {
          totalRequested: attendanceInfo.length,
          updatedCount: 0,
          alreadyMarkedCount: 0,
          missingDeploymentCount: attendanceInfo.length,
        },
        details: {
          updatedClients: [],
          alreadyMarkedClients: [],
          missingDeploymentClients: attendanceInfo.map(
            (item) => item.Client_Name
          ),
        },
        message:
          "No active deployment records were found for the selected month.",
      };
    }

    const operations: any[] = [];
    const updatedClients: string[] = [];
    const alreadyMarkedClients: string[] = [];
    const missingDeploymentClients: string[] = [];

    for (const attendance of attendanceInfo) {
      const matchedRecord = records.find(
        (record: any) =>
          String(record.ClientId).trim() ===
            String(attendance.Client_Id).trim() &&
          String(record.HCAId).trim() ===
            String(attendance.HCA_Id).trim()
      );

      if (!matchedRecord) {
        missingDeploymentClients.push(attendance.Client_Name);
        continue;
      }

      const dateObj = new Date(attendance.date);
      const selectedDateKey = dateObj.toISOString().slice(0, 10);

      const cleanedAttendance = Array.isArray(
        matchedRecord.ClientAttendance
      )
        ? matchedRecord.ClientAttendance.filter(
            (a: any) => a && typeof a === "object"
          )
        : [];

      const alreadyMarked = cleanedAttendance.some((a: any) => {
        const attendanceDate =
          a?.AttendanceDate || a?.AttendenceDate;

        const attendanceDateKey =
          a?.dateKey ||
          (attendanceDate
            ? new Date(attendanceDate)
                .toISOString()
                .slice(0, 10)
            : null);

        if (!attendanceDateKey) return false;

        return (
          attendanceDateKey === selectedDateKey &&
          String(a.Client_Id).trim() ===
            String(attendance.Client_Id).trim() &&
          String(a.HCA_Id).trim() ===
            String(attendance.HCA_Id).trim()
        );
      });

      if (alreadyMarked) {
        alreadyMarkedClients.push(attendance.Client_Name);
        continue;
      }

      const attendanceEntry = {
        dateKey: selectedDateKey,
        AttendanceDate: dateObj,
        Client_Id: attendance.Client_Id,
        Client_Name: attendance.Client_Name,
        HCA_Id: attendance.HCA_Id,
        HCA_Name: attendance.HCA_Name,
        Status: attendance.status,
        AdminAttendance: true,
        CreatedAt: new Date(),
        UpdatedAt: new Date(),
        UpdatedBy: LogInUser || "Admin",
      };

      operations.push({
        updateOne: {
          filter: { _id: matchedRecord._id },
          update: {
            $push: {
              ClientAttendance: attendanceEntry,
            },
            $set: {
              UpdatedAt: new Date(),
              UpdatedBy: LogInUser || "Admin",
            },
          },
        },
      });

      updatedClients.push(attendance.Client_Name);
    }

    if (operations.length > 0) {
      await collection.bulkWrite(operations, {
        ordered: false,
      });
    }

    const summary = {
      totalRequested: attendanceInfo.length,
      updatedCount: updatedClients.length,
      alreadyMarkedCount: alreadyMarkedClients.length,
      missingDeploymentCount: missingDeploymentClients.length,
    };

    const details = {
      updatedClients,
      alreadyMarkedClients,
      missingDeploymentClients,
    };

    if (
      updatedClients.length === 0 &&
      alreadyMarkedClients.length === 1 &&
      attendanceInfo.length === 1
    ) {
      return {
        success: false,
        summary,
        details,
        message: "Attendance has already been marked for this client.",
      };
    }

    if (
      updatedClients.length === 0 &&
      missingDeploymentClients.length === 1 &&
      attendanceInfo.length === 1
    ) {
      return {
        success: false,
        summary,
        details,
        message: "No deployment record found for this client.",
      };
    }

    if (
      updatedClients.length === 1 &&
      attendanceInfo.length === 1
    ) {
      return {
        success: true,
        summary,
        details,
        message: "Attendance marked successfully for the client.",
      };
    }

    if (
      updatedClients.length === attendanceInfo.length
    ) {
      return {
        success: true,
        summary,
        details,
        message:
          "Attendance was marked successfully for all selected clients.",
      };
    }

    if (
      updatedClients.length === 0 &&
      alreadyMarkedClients.length === attendanceInfo.length
    ) {
      return {
        success: false,
        summary,
        details,
        message:
          "Attendance was already marked for all selected clients.",
      };
    }

    if (
      updatedClients.length === 0 &&
      missingDeploymentClients.length === attendanceInfo.length
    ) {
      return {
        success: false,
        summary,
        details,
        message:
          "No deployment records were found for the selected clients.",
      };
    }

    if (updatedClients.length === 0) {
      return {
        success: false,
        summary,
        details,
        message: "No attendance records were updated.",
      };
    }

    return {
      success: true,
      summary,
      details,
      message: "Attendance processing completed with partial success.",
    };
  } catch (error: any) {
    return {
      success: false,
      summary: {
        totalRequested: attendanceInfo?.length || 0,
        updatedCount: 0,
        alreadyMarkedCount: 0,
        missingDeploymentCount: 0,
      },
      details: {
        updatedClients: [],
        alreadyMarkedClients: [],
        missingDeploymentClients: [],
      },
      message:
        "An error occurred while updating client attendance. Please try again later.",
      error: error.message,
    };
  }
};
export const EditAttendanceByClientId = async (
  clientId: string,
  hcpId:any,
  HcaName:any,
  ClientName:any,
  UpdateBy:any,
  Month: any,
  attendenceDate: string,
  status: "FULL" | "HALF" | "ABSENT",
  UpdatedBy: string,
  AbsentReason:any
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const normalizeMonth = (month: string) => {
      const [year, m] = month.split("-");
      return `${year}-${Number(m)}`;
    };

    const normalizedMonth = normalizeMonth(Month);

    const statusMap = {
      FULL: { HCPAttendence: true, AdminAttendece: true },
      HALF: { HCPAttendence: true, AdminAttendece: false },
      ABSENT: { HCPAttendence: false, AdminAttendece: false },
    };

    const flags = statusMap[status];

    const start = new Date(`${attendenceDate}T00:00:00.000Z`);

    const existing = await collection.findOne({
      ClientId: clientId,
      HCAId:hcpId,
      Month: normalizedMonth,
      Attendance: {
        $elemMatch: { AttendenceDate: start },
      },
    });

    if (existing) {
     await collection.updateOne(
  {
    ClientId: clientId,
    HCAId: hcpId,
    Month: normalizedMonth,
    "Attendance.AttendenceDate": start,
  },
  {
    $set: {
      "Attendance.$.HCPAttendence": flags.HCPAttendence,
      "Attendance.$.AdminAttendece": flags.AdminAttendece,

      
      "Attendance.$.Client_Id": clientId,
      "Attendance.$.Client_Name": ClientName,
      "Attendance.$.HCA_Id": hcpId,
      "Attendance.$.HCA_Name": HcaName,
      "Attendance.$.Reason":AbsentReason,

      "Attendance.$.UpdatedAt": new Date(),
      "Attendance.$.UpdatedBy": UpdateBy || "",
    },
  }
);

      return {
        success: true,
        message: "Attendance updated Successfully",
      };
    }

    const newAttendance = {
      AttendenceDate: start,
      HCPAttendence: flags.HCPAttendence,
      AdminAttendece: flags.AdminAttendece,
      Client_Id: clientId,
      Client_Name: ClientName,
      HCA_Id: hcpId,
      HCA_Name: HcaName,
      Reason:AbsentReason,
      CreatedAt: new Date(),
      UpdatedAt: new Date(),
      UpdatedBy: UpdateBy || "",
    };

    await collection.updateOne(
      {
        ClientId: clientId,
            HCAId:hcpId,
        Month: normalizedMonth,
      },
      {
        $push: {
          Attendance: newAttendance as any,
        },
      },
      { upsert: true }
    );

    return {
      success: true,
      message: "Attendance created and added Successfully",
    };
  } catch (error: any) {
    console.error("❌ Error editing attendance:", error);
    return {
      success: false,
      message: error.message,
    };
  }
};

export const EditAttendanceByDateRange = async (
  clientId: string,
  HCPId:any,
  Month: string,
  startDate: string,   // "2026-02-12"
  endDate: string,     // "2026-02-19"
  status: "FULL" | "HALF" | "ABSENT",
  UpdatedBy: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const normalizeMonth = (month: string) => {
      const [year, m] = month.split("-");
      return `${year}-${Number(m)}`;
    };

    const normalizedMonth = normalizeMonth(Month);

    const statusMap = {
      FULL: { HCPAttendence: true, AdminAttendece: true },
      HALF: { HCPAttendence: true, AdminAttendece: false },
      ABSENT: { HCPAttendence: false, AdminAttendece: false },
    };

    const flags = statusMap[status];

    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${endDate}T00:00:00.000Z`);

    let currentDate = new Date(start);

    while (currentDate <= end) {
      const existing = await collection.findOne({
        ClientId: clientId,
        HCAId:HCPId,
        Month: normalizedMonth,
        Attendance: {
          $elemMatch: { AttendenceDate: currentDate },
        },
      });

      if (existing) {
        await collection.updateOne(
          {
            ClientId: clientId,
             HCAId:HCPId,
            Month: normalizedMonth,
            "Attendance.AttendenceDate": currentDate,
          },
          {
            $set: {
              "Attendance.$.HCPAttendence": flags.HCPAttendence,
              "Attendance.$.AdminAttendece": flags.AdminAttendece,
              "Attendance.$.UpdatedAt": new Date(),
              "Attendance.$.UpdatedBy": UpdatedBy || "",
            },
          }
        );
      } else {
        const newAttendance = {
          AttendenceDate: new Date(currentDate),
          HCPAttendence: flags.HCPAttendence,
          AdminAttendece: flags.AdminAttendece,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
          UpdatedBy: UpdatedBy || "",
        };

        await collection.updateOne(
          {
            ClientId: clientId,
             HCAId:HCPId,
            Month: normalizedMonth,
          },
          {
            $push: {
              Attendance: newAttendance as any,
            },
          },
          { upsert: true }
        );
      }

      // Move to next day
      currentDate.setUTCDate(currentDate.getUTCDate() + 1);
    }

    return {
      success: true,
      message: "Attendance updated Successfully for selected date range.",
    };
  } catch (error: any) {
    console.error("❌ Error editing attendance:", error);
    return {
      success: false,
      message: error.message,
    };
  }
};

export const getCreatedInvoiceInfo = async (
  clientId: string,
  startDate: string,
HCA_Id:any
) => {
  try {
    const db = (await clientPromise).db("CurateInformation");

    return await db.collection("Invoices").findOne(
      {
        ClienId: clientId,
    HCA_Id:HCA_Id,
        SeriviceStartDate: startDate,
      },
      {
        projection: { _id: 0 }, // return only needed fields if possible
      }
    );
  } catch (error) {
    console.error("Error fetching invoice info:", error);
    return null;
  }
};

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

export const GetInvoiceLength = async () => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");

    const invoiceCount = await collection.countDocuments();

    return invoiceCount;
  } catch (e) {
    console.error("Error fetching invoice count:", e);
    return 0;
  }
};
export const GetInvoiceInfoforInvoicePage = async (
  month: string | number,
  year: string | number
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");

    let query: any = {};

    // ---------------------------------------------------------
    // 1. Existing Month / Year Filter
    // ---------------------------------------------------------

    if (month !== "All" && year !== "All") {
      const monthNumber = Number(month);
      const yearNumber = Number(year);

      query = {
        $or: [
          {
            SeriviceStartDate: {
              $regex: `^([1-9]|[12][0-9]|3[01])\\/${monthNumber}\\/${yearNumber}$`,
            },
          },
          {
            ServiceStartDate: {
              $regex: `^([1-9]|[12][0-9]|3[01])\\/${monthNumber}\\/${yearNumber}$`,
            },
          },
          {
            StartDate: {
              $regex: `^([1-9]|[12][0-9]|3[01])\\/${monthNumber}\\/${yearNumber}$`,
            },
          },
          {
            DeployDate: {
              $regex: `^([1-9]|[12][0-9]|3[01])\\/${monthNumber}\\/${yearNumber}$`,
            },
          },
        ],
      };
    } else if (month === "All" && year !== "All") {
      const yearNumber = Number(year);

      query = {
        $or: [
          {
            SeriviceStartDate: {
              $regex: `\\/\\d{1,2}\\/${yearNumber}$`,
            },
          },
          {
            ServiceStartDate: {
              $regex: `\\/\\d{1,2}\\/${yearNumber}$`,
            },
          },
          {
            StartDate: {
              $regex: `\\/\\d{1,2}\\/${yearNumber}$`,
            },
          },
          {
            DeployDate: {
              $regex: `\\/\\d{1,2}\\/${yearNumber}$`,
            },
          },
        ],
      };
    }

    // ---------------------------------------------------------
    // 2. Get Invoices for Selected Month
    // ---------------------------------------------------------

    const invoiceData = await collection
      .find(query)
      .toArray();

    // ---------------------------------------------------------
    // 3. Get Invoice Number for Every Client
    // ---------------------------------------------------------

    const allInvoiceNumbers = await collection
      .find(
        {
          ClienId: { $exists: true, $ne: null },
          Invoice: { $exists: true, $ne: "" },
        },
        {
          projection: {
            _id: 0,
            ClienId: 1,
            Invoice: 1,
          },
        }
      )
      .sort({ _id: 1 })
      .toArray();

    // ---------------------------------------------------------
    // 4. Create ClientId -> InvoiceNumber Map
    // ---------------------------------------------------------

    const invoiceNumberMap = new Map<string, string>();

    for (const item of allInvoiceNumbers) {
      const clientId = String(item.ClienId);

      if (!invoiceNumberMap.has(clientId)) {
        invoiceNumberMap.set(
          clientId,
          String(item.Invoice)
        );
      }
    }

    // ---------------------------------------------------------
    // 5. Get Unique Client IDs from Selected Records
    // ---------------------------------------------------------

    const clientIds = [
      ...new Set(
        invoiceData
          .map((item: any) => item.ClienId)
          .filter(
            (id: any) =>
              id !== undefined &&
              id !== null &&
              String(id).trim() !== ""
          )
          .map((id: any) => String(id))
      ),
    ];

    // ---------------------------------------------------------
    // 6. Calculate Total Due for All Selected Clients
    //    Single Aggregation Instead of Query Per Client
    // ---------------------------------------------------------

    const settlementData =
      clientIds.length > 0
        ? await collection
            .aggregate([
              {
                $match: {
                  ClienId: { $in: clientIds },
                },
              },
              {
                $group: {
                  _id: {
                    $toString: "$ClienId",
                  },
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
                },
              },
            ])
            .toArray()
        : [];

    // ---------------------------------------------------------
    // 7. Create ClientId -> TotalDue Map
    // ---------------------------------------------------------

    const totalDueMap = new Map<string, number>();

    for (const item of settlementData) {
      totalDueMap.set(
        String(item._id),
        Number(item.TotalDue) || 0
      );
    }

    // ---------------------------------------------------------
    // 8. Add Invoice Number + Settlement Information
    // ---------------------------------------------------------

    const safeUsers = invoiceData.map((user: any) => {
      const clientId = String(user.ClienId ?? "");

      const totalDue =
        totalDueMap.get(clientId) || 0;

      const totalRefund = Math.max(
        0,
        Number(user.RefundAmount) || 0
      );

      const finalClientDue =
        totalDue - totalRefund;

      let settlementStatus = "Settled";

      if (finalClientDue > 0) {
        settlementStatus = "Client Due";
      } else if (finalClientDue < 0) {
        settlementStatus = "Company Due";
      }

      return {
        ...user,

        _id: user._id.toString(),

        // Existing Invoice Fallback
        Invoice:
          user.Invoice ||
          invoiceNumberMap.get(clientId) ||
          "",

        // Settlement Information
        TotalDue: totalDue,
        TotalRefund: totalRefund,
        FinalClientDue: finalClientDue,
        SettlementStatus: settlementStatus,
      };
    });

    return safeUsers;

  } catch (e) {
    console.error(
      "GetInvoiceInfoforInvoicePage error:",
      e
    );

    return [];
  }
};

export const GetInvoiceInfoforAdvanceFilterInvoicePage = async (
  fromDate: string,
  toDate: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Invoices");

    const from = new Date(`${fromDate}T00:00:00`);
    const to = new Date(`${toDate}T23:59:59`);

    const query = {
      $or: [
        {
          $expr: {
            $and: [
              {
                $gte: [
                  {
                    $dateFromString: {
                      dateString: "$SerivceStartDate",
                      format: "%d/%m/%Y",
                      onError: null,
                      onNull: null,
                    },
                  },
                  from,
                ],
              },
              {
                $lte: [
                  {
                    $dateFromString: {
                      dateString: "$SerivceStartDate",
                      format: "%d/%m/%Y",
                      onError: null,
                      onNull: null,
                    },
                  },
                  to,
                ],
              },
            ],
          },
        },

        {
          $expr: {
            $and: [
              {
                $gte: [
                  {
                    $dateFromString: {
                      dateString: "$ServiceStartDate",
                      format: "%d/%m/%Y",
                      onError: null,
                      onNull: null,
                    },
                  },
                  from,
                ],
              },
              {
                $lte: [
                  {
                    $dateFromString: {
                      dateString: "$ServiceStartDate",
                      format: "%d/%m/%Y",
                      onError: null,
                      onNull: null,
                    },
                  },
                  to,
                ],
              },
            ],
          },
        },

        {
          $expr: {
            $and: [
              {
                $gte: [
                  {
                    $dateFromString: {
                      dateString: "$StartDate",
                      format: "%d/%m/%Y",
                      onError: null,
                      onNull: null,
                    },
                  },
                  from,
                ],
              },
              {
                $lte: [
                  {
                    $dateFromString: {
                      dateString: "$StartDate",
                      format: "%d/%m/%Y",
                      onError: null,
                      onNull: null,
                    },
                  },
                  to,
                ],
              },
            ],
          },
        },

        {
          $expr: {
            $and: [
              {
                $gte: [
                  {
                    $dateFromString: {
                      dateString: "$DeployDate",
                      format: "%d/%m/%Y",
                      onError: null,
                      onNull: null,
                    },
                  },
                  from,
                ],
              },
              {
                $lte: [
                  {
                    $dateFromString: {
                      dateString: "$DeployDate",
                      format: "%d/%m/%Y",
                      onError: null,
                      onNull: null,
                    },
                  },
                  to,
                ],
              },
            ],
          },
        },
      ],
    };

    const invoiceData = await collection
      .find(query)
      .toArray();

    return invoiceData.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));

  } catch (error) {
    console.error(
      "GetInvoiceInfoforInvoicePage error:",
      error
    );

    return [];
  }
};
export const GetTerminationInfo=async()=>{
  try{
const cluster=await clientPromise
const db=cluster.db("CurateInformation")
const collection=db.collection("Termination")
const TimeSheetInfoData=await collection.find().toArray()

const safeUsers = TimeSheetInfoData.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));
return safeUsers
  }catch(e){

  }
}


export const GetTerminationInfoForTerminationPage = async (
  month: string | number,
  year: string | number
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Termination");

    let query: any = {};

    // Month + Year
    if (month !== "" && year !== "") {
      const monthNumber = Number(month);
      const yearNumber = Number(year);

      query = {
        StartDate: {
          $regex: `^([1-9]|[12][0-9]|3[01])\\/${monthNumber}\\/${yearNumber}$`,
        },
      };
    }

    // All Months + specific Year
    else if (month === "" && year !== "") {
      const yearNumber = Number(year);

      query = {
        StartDate: {
          $regex: `\\/\\d{1,2}\\/${yearNumber}$`,
        },
      };
    }

    // All Months + All Years
    else {
      query = {};
    }



    const TimeSheetInfoData = await collection
      .find(query)
      .toArray();

    const safeUsers = TimeSheetInfoData.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));

   

    return safeUsers;
  } catch (e) {
    console.error("GetTerminationInfo error:", e);
    return [];
  }
};


export const GetUserInformation = async (UserIdFromLocal: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const UserInformation: any = await collection.findOne({
      userId: UserIdFromLocal,
    });

    if (!UserInformation) return null;

    const decryptedInfo: any = {
      ...UserInformation,
      _id: UserInformation._id?.toString() ?? null,
    };

    for (const [key, value] of Object.entries(UserInformation)) {
      if (
        value &&
        typeof value === "object" &&
        "iv" in value &&
        "content" in value
      ) {
        try {
          decryptedInfo[key] = decrypt(value as { iv: string; content: string });
        } catch (e) {
          console.warn(`Failed to decrypt field ${key}:`, e);
          decryptedInfo[key] = value; 
        }
      }
    }

    return decryptedInfo;
  } catch (err) {
    console.error("Error in GetUserInformation:", err);
    return null;
  }
};
export const updateServicePrice = async (
  clientId: string,
  careTakerPrice: number | string
): Promise<{ success: boolean }> => {
  try {
    if (!clientId) {
      throw new Error("ClientId is required");
    }

    if (
      careTakerPrice === null ||
      careTakerPrice === undefined ||
      careTakerPrice === ""
    ) {
      throw new Error("Care Taker Price is required");
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Deployment");

    const result = await collection.updateOne(
      { ClientId: clientId },
      {
        $set: {
          CareTakerPrice: careTakerPrice,
          UpdatedAt: new Date()
        }
      },
      { upsert: true }
    );

    return {
      success: result.acknowledged && result.matchedCount > 0
    };
  } catch (error) {
    console.error("updateServicePrice error:", error);
    return { success: false };
  }
};


export const UpdatePaymentVerificationStatusInDb = async (
  HCAId: string,
  ClientId: string,
  value: string,
  MonthInfo: string,
  UpdateType: string[],
  MergedClienid: any,
  SourceRows: any[]
) => {
  try {
    if (
      !HCAId ||
      !ClientId ||
      !Array.isArray(UpdateType) ||
      UpdateType.length === 0
    ) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const results: any[] = [];

    for (const type of UpdateType) {

      // Find the original record for this payment type
      const sourceRow = SourceRows.find(
        (source: any) => source.PreviewInfo === type
      );

      if (!sourceRow) {
        results.push({
          type,
          success: false,
          message: "Source payment record not found",
        });

        continue;
      }

      let collection: any;
      let filter: any;

      switch (type) {

        case "OnService Payments": {
          collection = db.collection("Deployment");

          filter = {
            ClientId: sourceRow.ClientId || ClientId,
            HCAId,
            Month: MonthInfo,
          };

          break;
        }

        case "Replacement Payments": {
          collection = db.collection("Replacement");

          const replacementClientId =
            UpdateType.includes("OnService Payments")
              ? MergedClienid
              : sourceRow.ClientId || ClientId;

          filter = {
            ClientId: replacementClientId,
            HCAId,
            Month: MonthInfo,
          };

          break;
        }

        case "Termination Payments": {
          collection = db.collection("Termination");

          // IMPORTANT:
          // Get StartDate from the actual Termination source row.
          const terminationStartDate =
            sourceRow.TerminationStartDate ||
            sourceRow.StartDate;

          if (!terminationStartDate) {
            results.push({
              type,
              success: false,
              message: "Termination StartDate is missing",
            });

            continue;
          }

          filter = {
            HCAid: HCAId,
            StartDate: terminationStartDate,
          };

          console.log("Termination Update Filter:", filter);

          break;
        }

        default: {
          results.push({
            type,
            success: false,
            message: `Invalid UpdateType: ${type}`,
          });

          continue;
        }
      }

      const result = await collection.updateOne(
        filter,
        {
          $set: {
            PaymentVerificationStatus: value,
            UpdatedAt: new Date(),
          },
        }
      );

      results.push({
        type,
        success: result.matchedCount > 0,
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount,

        message:
          result.matchedCount === 0
            ? "Record not found"
            : result.modifiedCount > 0
            ? "Updated successfully"
            : "No changes required",
      });
    }

    // ALL requested payment types must succeed
    const allUpdated =
      results.length === UpdateType.length &&
      results.every((result) => result.success);

    console.log("Payment Verification Results:", results);

    return {
      success: allUpdated,
      results,
      message: allUpdated
        ? "All payment statuses updated successfully"
        : "One or more payment statuses failed to update",
    };

  } catch (error) {
    console.error(
      "UpdatePaymentVerificationStatusInDb Error:",
      {
        HCAId,
        ClientId,
        MonthInfo,
        UpdateType,
        error,
      }
    );

    return {
      success: false,
      message: "Failed to update payment verification status",
    };
  }
};

export const UpdatePaymentVerificationStatusInReplacementDb = async (
  HCAId: string,
  ClientId: string,
  value: string,
  MonthInfo: string
) => {
  try {
    
    if (!HCAId || !ClientId || !MonthInfo) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Replacement");

    const result = await collection.updateOne(
      {
        ClientId,
        HCAId,
        Month: MonthInfo,
      },
      {
        $set: {
          PaymentVerificationStatus: value,
          UpdatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "Deployment record not found",
      };
    }

    return {
      success: true,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
      message:
        result.modifiedCount > 0
          ? "Payment verification status updated successfully"
          : "No changes were required",
    };
  } catch (error) {
    console.error(
      "UpdatePaymentVerificationStatusInDb Error:",
      {
        HCAId,
        ClientId,
        MonthInfo,
        error,
      }
    );

    return {
      success: false,
      message: "Failed to update payment verification status",
    };
  }
};
export const UpdateRefundAmountfromInoice = async (
  Client_Id: string,
  ServiceStartDate: any, 
  RefundAmount: number,
  RefundDate:any,
  RefundDays:any,
 
  HCAId:any
) => {
  

  try {
   

    const client = await clientPromise;

  

    const db = client.db("CurateInformation");
    const collection = db.collection("Invoices");




    const result = await collection.updateOne(
        {
    ClienId: Client_Id,
   $or: [
      { HCA_Id: HCAId },
      { HCAId: HCAId },
    ],
    SeriviceStartDate: ServiceStartDate,
  },
      {
        $set: {
          RefundAmount: RefundAmount,
            RefundDate:RefundDate,
  RefundDays:RefundDays,

  HCAId:HCAId
        },
      }
    );

    console.timeEnd("MongoUpdate");

  

    if (result.matchedCount === 0) {
      console.warn("No matching document found.");

      console.timeEnd("UpdateRefundAmount");

      return {
        success: false,
        message: "No matching document found",
      };
    }

    console.timeEnd("UpdateRefundAmount");

    return {
      success: true,
      message: "Refund amount updated successfully",
    };
  } catch (error) {
    console.error("UpdateRefundAmount Error:", error);

    console.timeEnd("UpdateRefundAmount");

    return {
      success: false,
      message: "Failed to update refund amount",
    };
  }
};
export const UpdatePaymentVerificationStatusInTerminationDb = async (
  HCAId: string,
  ClientId: string,
  value: string,
  MonthInfo: string
) => {
  try {
    
    if (!HCAId || !ClientId || !MonthInfo) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Termination");

    const result = await collection.updateOne(
      {
       ClientId: ClientId,
        HCAid:HCAId,
        StartDate: MonthInfo,
      },
      {
        $set: {
          PaymentVerificationStatus: value,
          UpdatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "Deployment record not found",
      };
    }

    return {
      success: true,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
      message:
        result.modifiedCount > 0
          ? "Payment verification status updated successfully"
          : "No changes were required",
    };
  } catch (error) {
    console.error(
      "UpdatePaymentVerificationStatusInDb Error:",
      {
        HCAId,
        ClientId,
        MonthInfo,
        error,
      }
    );

    return {
      success: false,
      message: "Failed to update payment verification status",
    };
  }
};
export const PostINPayblePage = async (
  HCAId: string,
  ClientId: string,
  MonthInfo: string,
  ImpData: any,
  GrandTotal: any,
  TotalHCPPay:any,
  MergedClienid:any

) => {
  try {
    if (!HCAId || !ClientId || !MonthInfo || !ImpData) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const payableCollection = db.collection("PayableINPaymentPage");

    // Remove Mongo _id if it exists
    const { _id, SourceRows, ...payableData } = ImpData;

    // Check if already exists
    const existingPayable = await payableCollection.findOne({
      HCAId,
      Month: MonthInfo,
    });

    // ============================
    // UPDATE EXISTING
    // ============================
    if (existingPayable) {
      const result = await payableCollection.updateOne(
        {
          HCAId,
          Month: MonthInfo,
        },
        {
          $set: {
            ...payableData,
            GrandTotalAmount: GrandTotal,
            TotalHcaPayment:TotalHCPPay,
            UpdatedAt: new Date(),
          },
        }
      );

      return {
        success: true,
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount,
        message: "Payable record updated successfully.",
      };
    }

    // ============================
    // INSERT NEW
    // ============================

    const insertResult = await payableCollection.insertOne({
      ...payableData,

      HCAId,
      ClientId,

      Month: MonthInfo,

      GrandTotalAmount: GrandTotal,
 TotalHcaPayment:TotalHCPPay,
      // Helpful for future reporting
      PaymentSources: ImpData.MergedPreviewInfos || [],
  MergedClienid:MergedClienid,

      CreatedAt: new Date(),
      UpdatedAt: new Date(),
    });

    return {
      success: true,
      insertedId: insertResult.insertedId.toString(),
      message: "Payable page created successfully.",
    };
  } catch (error) {
    console.error("PostINPayblePage Error:", error);

    return {
      success: false,
      message: "Failed to create payable page.",
    };
  }
};
export const UpdateDeploymentPreviewStatus = async (
  HCAId: string,
  ClientId: string,
  MonthInfo: string
) => {
  try {
    if (!HCAId || !ClientId || !MonthInfo) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const deploymentCollection = db.collection("Deployment");

    const result = await deploymentCollection.updateOne(
      {
        HCAId,
        ClientId,
        Month: MonthInfo,
      },
      {
        $set: {
          PreviewINPaymentPage: "Disabled",
          UpdatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "Deployment record not found.",
      };
    }

    return {
      success: true,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
      message: "Deployment updated successfully.",
    };
  } catch (error) {
    console.error("UpdateDeploymentPreviewStatus Error:", error);

    return {
      success: false,
      message: "Failed to update Deployment.",
    };
  }
};
export const PostINPayblePageforRepleasments = async (
  HCAId: string,
  ClientId: string,
  MonthInfo: string
) => {
  try {
    if (!HCAId || !ClientId || !MonthInfo) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const replacementCollection = db.collection("Replacement");

    const result = await replacementCollection.updateOne(
      {
        HCAId,
        ClientId,
        Month: MonthInfo,
      },
      {
        $set: {
          PreviewINPaymentPage: "Disabled",
          UpdatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "Replacement record not found.",
      };
    }

    return {
      success: true,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
      message: "Replacement updated successfully.",
    };
  } catch (error) {
    console.error("PostINPayblePageforRepleasments Error:", error);

    return {
      success: false,
      message: "Failed to update Replacement.",
    };
  }
};
export const PostINPayblePageforTermination = async (
  HCAId: string,
  ClientId: string,
  MonthInfo: string,
  StartDate: string
) => {
  try {
    if (!HCAId || !ClientId || !MonthInfo || !StartDate) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const terminationCollection = db.collection("Termination");

    const result = await terminationCollection.updateOne(
      {
        HCAid: HCAId,
        ClientId,
        StartDate,
      },
      {
        $set: {
          PreviewINPaymentPage: "Disabled",
          UpdatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "Termination record not found.",
      };
    }

    return {
      success: true,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
      message: "Termination updated successfully.",
    };
  } catch (error) {
    console.error("PostINPayblePageforTermination Error:", error);

    return {
      success: false,
      message: "Failed to update Termination.",
    };
  }
};

export const PostINRejectionDb = async (
  RejectionInfo: Record<string, any>,
  Reason: string,
  MonthInfo: string
) => {
  try {
    if (!RejectionInfo || !Reason || !MonthInfo) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const rejectionCollection = db.collection("PaymentRejections");
        const payableCollection = db.collection("PayableINPaymentPage");

    const filter = {
      ClientId:RejectionInfo.ClientId,
      HCAId:RejectionInfo.HCAId,
      Month: MonthInfo,
    };
 


    const { _id, ...rejectionData } = RejectionInfo;

const payload = {
  ...rejectionData,
  Reason: String(Reason).trim(),
  Month: String(MonthInfo).trim(),
  CreatedAt: new Date(),
  UpdatedAt: new Date(),
};

const result = await rejectionCollection.insertOne(payload);
const deleteResult = await payableCollection.deleteMany(filter);
    return {
      success: true,
      insertedId: result.insertedId.toString(),
      message: "Rejection information saved successfully",
    };
  } catch (error: any) {
    console.error("PostINRejectionDb Error:", error);

    return {
      success: false,
      message: error?.message || "Failed to save rejection information",
    };
  }
};
export const PostINSuccesfulPaymentsDb = async (
  PaymentInfo:any,
  NeftTransactionNumber: any,
  MonthInfo: any,
  ImpId:any,
  ImpBank:any
) => {
  try {
 
 if (
  !PaymentInfo ||
  !String(NeftTransactionNumber || '').trim() ||
  !String(MonthInfo || '').trim() ||
  PaymentInfo.ClientId == null ||
  PaymentInfo.HCAId == null
) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const successfulPaymentsCollection =
      db.collection("SuccessfulPayments");
    const payableCollection = db.collection("PayableINPaymentPage");

    const CompiteRegisterd= db.collection("CompliteRegistrationInformation");

const date = new Date();

const now = `${date.toLocaleDateString("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})} | ${date.toLocaleTimeString("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
})}`;

    const payload = {
      ...PaymentInfo,
      NeftTransactionNumber: String(NeftTransactionNumber).trim(),
      Bank:String(ImpBank || "").trim(),
      Month: String(MonthInfo).trim(),
      CreatedAt: now,
      UpdatedAt: now,
    };

const HCPPaymentInfo = {
  total: PaymentInfo.total,
  advance: PaymentInfo.advance,
  hostelFee: PaymentInfo.hostelFee,
  Other: PaymentInfo.Other,
  others: PaymentInfo.others,
  incentive: PaymentInfo.incentive,
  reject: PaymentInfo.reject,
  revert: PaymentInfo.revert,
  neft: PaymentInfo.neft,
  amount: PaymentInfo.amount,
  NeftTransactionNumber: String(NeftTransactionNumber).trim(),
  Bank: String(ImpBank || "").trim(),
  Month: String(MonthInfo).trim(),
  CreatedAt: now,
  TotalHcaPayment:PaymentInfo.TotalHcaPayment
};

    const existingPayment = await successfulPaymentsCollection.findOne({
      ClientId: PaymentInfo.ClientId,
      HCAId: PaymentInfo.HCAId,
      Month: String(MonthInfo).trim(),
      NeftTransactionNumber: String(NeftTransactionNumber).trim(),
    });

    if (existingPayment) {
      return {
        success: false,
        message: "Payment already exists",
      };
    }

    const insertResult = await successfulPaymentsCollection.insertOne(payload);
    const result = await CompiteRegisterd.updateOne(
  { "HCAComplitInformation.UserId": ImpId },
  {
    $push: {
      "HCAComplitInformation.PaymentHistory": HCPPaymentInfo,
    }as any,
  }
);

    const filter = {
      ClientId: PaymentInfo.ClientId ,
      HCAId: PaymentInfo.HCAId,
      Month: MonthInfo,
    };
 const deleteResult = await payableCollection.deleteMany(filter);
    await payableCollection.updateOne(
      {
        ClientId: PaymentInfo.ClientId,
        HCAId: PaymentInfo.HCAId,
        Month: String(MonthInfo).trim(),
      },
      {
        $set: {
          NeftNumber: String(NeftTransactionNumber).trim(),
          UpdatedAt: now,
        },
      }
    );

    return {
      success: true,
      insertedId: insertResult.insertedId.toString(),
      message: "Successful payment information saved successfully",
    };
  } catch (error: any) {
    console.error("PostINSuccesfulPaymentsDb Error:", error);

    return {
      success: false,
      message:
        error?.message || "Failed to save successful payment information",
    };
  }
};

export const GetSuccesfulPaymentData=async()=>{
  try{
   const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
const successfulPaymentsCollection =db.collection("SuccessfulPayments");
  const Results=await successfulPaymentsCollection.find(
        {},
        { projection: { 
NeftNumber: 1,
ServiceState:1,
NeftTransactionNumber:1,
 GrandTotalAmount: 1, 
ClientId: 1,
Month:1,
HCAId:1,
HCAName: 1,
Attendance:1,
CreatedAt:1 } }
      ).toArray()

      return Results
   
  }catch(err:any){
    
  }
}

export const GetRejectedPaymentData=async()=>{
  try{
   const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
const successfulPaymentsCollection =db.collection("PaymentRejections");
  const Results=await successfulPaymentsCollection.find(
        {},
        { projection: { 
NeftNumber: 1,
 GrandTotalAmount: 1, 
ClientId: 1,
Month:1,
HCAId:1,
HCAName: 1,
CreatedAt:1,
Reason:1,
Attendance:1
 } }
      ).toArray()

      return Results
   
  }catch(err:any){
    
  }
}
export const DeletePayableRecord = async (
  HCAId: string,
  ClientId: string,
  MonthInfo: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const payableCollection = db.collection("PayableINPaymentPage");

    const result = await payableCollection.deleteOne({
      HCAId,
      ClientId,
      Month: MonthInfo,
    });

    return {
      success: true,
      deletedCount: result.deletedCount,
      message: "Payable record deleted successfully.",
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      message: "Failed to delete payable record.",
    };
  }
};
export const UpdateStatusEnable = async (
  HCAId: string,
  ClientId: string,
  MonthInfo: string
) => {
  try {
   
    if (!HCAId?.trim() || !ClientId?.trim() || !MonthInfo?.trim()) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const deploymentCollection = db.collection("Deployment");
    const payableCollection = db.collection("PayableINPaymentPage");

    const filter = {
      ClientId,
      HCAId,
      Month: MonthInfo,
    };

    // Update deployment status
    const updateResult = await deploymentCollection.updateOne(filter, {
      $set: {
        PreviewINPaymentPage: "Enable",
        UpdatedAt: new Date(),
      },
    });

    if (updateResult.matchedCount === 0) {
      return {
        success: false,
        message: "Deployment record not found",
      };
    }

    const deleteResult = await payableCollection.deleteMany(filter);

    return {
      success: true,
      matchedCount: updateResult.matchedCount,
      modifiedCount: updateResult.modifiedCount,
      deletedCount: deleteResult.deletedCount,
      message: "Status enabled successfully",
    };
  } catch (error: any) {
    console.error("UpdateStatusEnable Error:", {
      message: error?.message,
      stack: error?.stack,
      HCAId,
      ClientId,
      MonthInfo,
    });

    return {
      success: false,
      message: "Failed to enable status",
    };
  }
};
export const UpdateStatusEnableinRepleasment = async (
  HCAId: string,
  ClientId: string,
  MonthInfo: string
) => {
  try {
   
    if (!HCAId?.trim() || !ClientId?.trim() || !MonthInfo?.trim()) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const deploymentCollection = db.collection("Replacement");
  const payableCollection = db.collection("PayableINPaymentPage");

    const filter = {
      ClientId,
      HCAId,
      Month: MonthInfo,
    };

    // Update deployment status
    const updateResult = await deploymentCollection.updateOne(filter, {
      $set: {
        PreviewINPaymentPage: "Enable",
        UpdatedAt: new Date(),
      },
    });
const deleteResult = await payableCollection.deleteMany(filter);
    if (updateResult.matchedCount === 0) {
      return {
        success: false,
        message: "Deployment record not found",
      };
    }

   

    return {
      success: true,
      matchedCount: updateResult.matchedCount,
      modifiedCount: updateResult.modifiedCount,
  
      message: "Status enabled successfully",
    };
  } catch (error: any) {
    console.error("UpdateStatusEnable Error:", {
      message: error?.message,
      stack: error?.stack,
      HCAId,
      ClientId,
      MonthInfo,
    });

    return {
      success: false,
      message: "Failed to enable status",
    };
  }
};
export const UpdateStatusEnableiNTermination = async (
  HCAId: string,
  ClientId: string,
  MonthInfo: string,
  ImpDate:any
) => {
  try {
   
    if (!HCAId?.trim() || !ClientId?.trim() || !MonthInfo?.trim()) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const deploymentCollection = db.collection("Termination");
    const payableCollection = db.collection("PayableINPaymentPage");

    const filter = {
      ClientId,
      HCAId,
      Month: MonthInfo,
    };

    // Update deployment status
    const updateResult = await deploymentCollection.updateOne(  {
        ClientId:ClientId,
     HCAid: HCAId,
      StartDate: ImpDate,
      }, {
      $set: {
        PreviewINPaymentPage: "Enable",
        UpdatedAt: new Date(),
      },
    });
const deleteResult = await payableCollection.deleteMany(filter);
    if (updateResult.matchedCount === 0) {
      return {
        success: false,
        message: "Deployment record not found",
      };
    }



    return {
      success: true,
      matchedCount: updateResult.matchedCount,
      modifiedCount: updateResult.modifiedCount,
  
      message: "Status enabled successfully",
    };
  } catch (error: any) {
    console.error("UpdateStatusEnable Error:", {
      message: error?.message,
      stack: error?.stack,
      HCAId,
      ClientId,
      MonthInfo,
    });

    return {
      success: false,
      message: "Failed to enable status",
    };
  }
};
export const UpdateStatusEnableinRejection = async (
  HCAId: string,
  ClientId: string,
  MonthInfo: string
) => {
  try {
   
    if (!HCAId?.trim() || !ClientId?.trim() || !MonthInfo?.trim()) {
      return {
        success: false,
        message: "Missing required parameters",
      };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const deploymentCollection = db.collection("Deployment");
    const rejectionCollection = db.collection("PaymentRejections");
  




    const filter = {
      ClientId,
      HCAId,
      Month: MonthInfo,
    };

    // Update deployment status
    const updateResult = await deploymentCollection.updateOne(filter, {
      $set: {
        PreviewINPaymentPage: "Enable",
        UpdatedAt: new Date(),
      },
    });
 const deleteResult = await rejectionCollection.deleteMany(filter);
    if (updateResult.matchedCount === 0) {
      return {
        success: false,
        message: "Deployment record not found",
      };
    }


    return {
      success: true,
      matchedCount: updateResult.matchedCount,
      modifiedCount: updateResult.modifiedCount,
      
      message: "Status enabled successfully",
    };
  } catch (error: any) {
    console.error("UpdateStatusEnable Error:", {
      message: error?.message,
      stack: error?.stack,
      HCAId,
      ClientId,
      MonthInfo,
    });

    return {
      success: false,
      message: "Failed to enable status",
    };
  }
};

export const SuitableHCPUpdate = async (ClientId: any,Impid:any, HCPId: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("TimeSheet");

    const updateResult = await collection.updateOne(
      { ClientId: ClientId,
        HCAId:Impid,
       },
      {
        $set: {
          HCAId: HCPId,
          updatedAt: new Date(),
        },
      }
    );

    return {
      success: updateResult.modifiedCount > 0,
      message:
        updateResult.modifiedCount > 0
          ?"Successfully assigned healthcare professional"
          : "No matching client found",
    };
  } catch (err) {
    console.error("Error in SuitableHCPUpdate:", err);
    return {
      success: false,
      message: "Failed to assign healthcare professional",
    };
  }
};




export const ClearEnquiry = async (userId: string) => {
  try {


const client = await clientPromise;


    const db = client.db("CurateInformation");
    const collection = db.collection("Registration");

    const result = await collection.deleteOne({ userId });

    if (result.deletedCount === 0) {
      return {
        success: false,
        message: "No enquiry found to delete",
      };
    }

    return {
      success: true,
      message: "Enquiry deleted Successfully",
    };
  } catch (error) {
    console.error("Error deleting enquiry:", error);
    return {
      success: false,
      message: "Failed to delete enquiry",
    };
  }
};

export const UpdateNewComments = async (
  ImpuserId: string,
  ImpComments: any
) => {
  try {
    const client = await clientPromise;

    const db = client.db("CurateInformation");
    const collection = db.collection("Registration");

    const NewComment = {
      Date: new Date().toISOString().split("T")[0],
      comment: ImpComments || "",
      Time: new Date().toLocaleTimeString(),
    };

    const existingUser = await collection.findOne({
      userId: ImpuserId,
    });

    if (Array.isArray(existingUser?.comments)) {
      await collection.updateOne(
        { userId: ImpuserId },
        {
          $push: {
            comments: NewComment,
          }as any,
        }
      );
    } else {
      await collection.updateOne(
        { userId: ImpuserId },
        {
          $set: {
            comments: [NewComment],
          },
        }
      );
    }

    return {
      success: true,
      message: "Comments Updated Successfully",
    };
  } catch (error) {
    console.error("Error updating comments:", error);

    return {
      success: false,
      message: "Failed to update comments",
    };
  }
};

export const UpdateNewserviceCharges= async (ImpuserId: string,ImpserviceCharges:any) => {
  try {


const client = await clientPromise;


    const db = client.db("CurateInformation");
    const collection = db.collection("Registration");

    const result = await collection.updateOne({ userId: ImpuserId }, {
      $set: {
        serviceCharges: ImpserviceCharges
      }
    });

   

    return {
      success: true,
      message: "Day Price Updated Successfully",
    };
  } catch (error) {
    console.error("Error deleting enquiry:", error);
    return {
      success: false,
      message: "Failed to delete enquiry",
    };
  }
};

export const ClearHCPEnquiry = async (userId: string) => {
  try {


const client = await clientPromise;


    const db = client.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");

    const result = await collection.deleteOne({    "HCAComplitInformation.UserId":userId });

    if (result.deletedCount === 0) {
      return {
        success: false,
        message: "No enquiry found to delete",
      };
    }

    return {
      success: true,
      message: "Enquiry deleted Successfully",
    };
  } catch (error) {
    console.error("Error deleting enquiry:", error);
    return {
      success: false,
      message: "Failed to delete enquiry",
    };
  }
};

export const RemoveClient = async (userId: string,HCPId:any) => {
  try {
    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("Deployment");

    const result = await collection.deleteOne({
      ClientId: userId,
HCAId:HCPId,
    });

    if (result.deletedCount === 0) {
      return {
        success: false,
        message: "No enquiry found to delete",
      };
    }

    return {
      success: true,
      message: "Client Removed Successfully",
    };
  } catch (error) {
    console.error("Error deleting enquiry:", error);
    return {
      success: false,
      message: "Failed to delete enquiry",
    };
  }
};
export const UpdateDeploymentStatus = async (
  userId: string,
  HCPId: any,
  MonthValue: any,
  ImpValue: any
) => {
  console.time("UpdateDeploymentStatus");

  try {
    console.time("MongoConnection");

    const client = await clientPromise;

    console.timeEnd("MongoConnection");

    const db = client.db("CurateInformation");
    const collection = db.collection("Deployment");

  

    console.time("MongoUpdate");

    const result = await collection.updateOne(
      {
        ClientId: userId,
        HCAId: HCPId,
        Month: MonthValue,
      },
      {
        $set: {
          Status: ImpValue,
        },
      }
    );

    

  

    if (result.matchedCount === 0) {
      console.warn("No matching document found.");

      console.timeEnd("UpdateDeploymentStatus");

      return {
        success: false,
        message: "No matching document found",
      };
    }

    console.timeEnd("UpdateDeploymentStatus");

    return {
      success: true,
      message: "Client Deployment Status Updated Successfully",
    };
  } catch (error) {
    console.error("UpdateDeploymentStatus Error:", error);

    console.timeEnd("UpdateDeploymentStatus");

    return {
      success: false,
      message: "Failed to update deployment status",
    };
  }
};
export const RemoveClientFromTimeSheet = async (userId: string) => {
  try {
    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("TimeSheet");

    const result = await collection.deleteOne({
      ClientId: userId,

    });

    if (result.deletedCount === 0) {
      return {
        success: false,
        message: "No enquiry found to delete",
      };
    }

    return {
      success: true,
      message: "Client Removed Successfully",
    };
  } catch (error) {
    console.error("Error deleting enquiry:", error);
    return {
      success: false,
      message: "Failed to delete enquiry",
    };
  }
};



export const GetUserCompliteInformation = async (UserIdFromLocal: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");

   
    const userId = String(UserIdFromLocal).trim();

   
    const UserInformation: any = await collection.findOne({
      "HCAComplitInformation.UserId": userId,
    });

    if (!UserInformation) return null;

    const info = UserInformation.HCAComplitInformation;


    const safeDecrypt = (field: any) => {
      if (!field || !field.iv || !field.content) return field;
      try {
        return decrypt(field);
      } catch (err) {
        console.warn("Failed to decrypt field:", field, err);
        return field; 
      }
    };

    const decryptedInfo = {
      ...info,
      "Patient Full Name":safeDecrypt(info["Patient Full Name"]),
      "Phone No 1": safeDecrypt(info["Phone No 1"]),
      "Phone No 2": safeDecrypt(info["Phone No 2"]),
      "Email Id": safeDecrypt(info["EmailId"]),
      "Client Aadhar No": safeDecrypt(info["Client Aadhar No"]),
      "PatientAadharNumber": safeDecrypt(info["patientAadharNumber"]),
      "Alternative Client Contact": safeDecrypt(info["Alternative Client Contact"]),
    };

    return {
      ...UserInformation,
      _id: UserInformation._id?.toString() ?? null,
      HCAComplitInformation: decryptedInfo,
    };
  } catch (err: any) {
    console.error("Error fetching user info:", err);
    return null;
  }
};

export const GetHCACompliteInformation = async (UserIdFromLocal: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");

    const userId = String(UserIdFromLocal).trim();

    const UserInformation: any = await collection.findOne({
      "HCAComplitInformation.UserId": userId,
    });

    if (!UserInformation) return null;

    const info = UserInformation.HCAComplitInformation;

    
    const safeDecrypt = (field: any) => {
      if (!field) return null;

    
      if (typeof field === "object" && field.iv && field.content) {
        try {
          return decrypt(field);
        } catch (err) {
          console.warn("Failed to decrypt field:", field, err);
          return null;
        }
      }

   
      return field;
    };

  
    const decryptedInfo = {
      ...info,

     
      "Title": info["Title"],
      "First Name": safeDecrypt(info["First Name"]),
      "Surname": safeDecrypt(info["Surname"]),
      "Father Name": safeDecrypt(info["Father Name"]),
      "Mother Name": safeDecrypt(info["Mother Name"]),
      "Husband Name": safeDecrypt(info["Husband Name"]),
      "Gender": info["Gender"],
      "Date of Birth": info["Date of Birth"],
      "Marital Status": info["Marital Status"],

   
      "EmailId": safeDecrypt(info["EmailId"]),
      "Mobile Number": safeDecrypt(info["Mobile Number"]),
      "Aadhar Card No": safeDecrypt(info["Aadhar Card No"]),
      "PAN Number": safeDecrypt(info["PAN Number"]),
      "Voter ID No": safeDecrypt(info["Voter ID No"]),
      "Ration Card No": safeDecrypt(info["Ration Card No"]),
      "BankAccountHolderName": safeDecrypt(info["BankAccountHolderName"]),

    
      "Permanent Address": info["Permanent Address"],
      "Current Address": info["Current Address"],
      "City/Postcode Permanent": info["City/Postcode Permanent"],
      "City/Postcode Current": info["City/Postcode Current"],

   
      "Higher Education": info["Higher Education"],
      "Higher Education Year Start": info["Higher Education Year Start"],
      "Higher Education Year End": info["Higher Education Year End"],
      "Professional Education": info["Professional Education"],
      "Professional Education Year Start": info["Professional Education Year Start"],
      "Professional Education Year End": info["Professional Education Year End"],

      
      "Registration Council": info["Registration Council"],
      "Registration No": info["Registration No"],
      "Professional Skill": info["Professional Skill"],
      "Certified By": info["Certified By"],
      "Professional Work 1": info["Professional Work 1"],
      "Professional Work 2": info["Higher Education"],
      "Experience": info["Experience"],


      "Height": info["Height"],
      "Weight": info["Weight"],
      "Hair Colour": info["Hair Colour"],
      "Eye Colour": info["Eye Colour"],
      "Complexion": info["Complexion"],
      "Any Deformity": info["Any Deformity"],
      "Mole/Body Mark 1": info["Mole/Body Mark 1"],
      "Mole/Body Mark 2": info["Mole/Body Mark 2"],


      "Report Previous Health Problems": info["Report Previous Health Problems"],
      "Report Current Health Problems": info["Report Current Health Problems"],

 
      "Source of Referral": info["Source of Referral"],
      "Date of Referral": info["Date of Referral"],

  
      "Reference 1 Name": info["Reference 1 Name"],
      "Reference 1 Aadhar": safeDecrypt(info["Reference 1 Aadhar"]),
      "Reference 1 Mobile": safeDecrypt(info["Reference 1 Mobile"]),
      "Reference 1 Address": info["Reference 1 Address"],
      "Reference 1 Relationship": info["Reference 1 Relationship"],

      "Reference 2 Name": info["Reference 2 Name"],
      "Reference 2 Aadhar": safeDecrypt(info["Reference 2 Aadhar"]),
      "Reference 2 Mobile": safeDecrypt(info["Reference 2 Mobile"]),
      "Reference 2 Address": info["Reference 2 Address"],

      
      "Service Hours 12hrs": info["Service Hours 12hrs"],
      "Service Hours 24hrs": info["Service Hours 24hrs"],
      "Preferred Service": info["Preferred Service"],

      
      "PaymentService": info["PaymentService"],
      "BankName": info["BankName"],
      "Payment Bank Account Number": safeDecrypt(info["Payment Bank Account Number"]),
      "IFSC Code": safeDecrypt(info["IFSC Code"]),
      "Bank Branch Address": info["Bank Branch Address"],
      "Bank Branch Name": info["Bank Branch Name"],
      "Branch City": info["Branch City"],
      "Branch State": info["Branch State"],
      "Branch Pincode": info["Branch Pincode"],

    
      "Languages": info["Languages"],
      "Type": info["Type"],
      "Specialties": info["Specialties"],

      
      "UserType": info["UserType"],
      "UserId": info["UserId"],
      "DocumentSkipReason": info["DocumentSkipReason"],
      "ProfilePic": info["ProfilePic"],
      "Documents": info["Documents"],
      "PaymentHistory":info["PaymentHistory"],
      "Reviews":info['Reviews'],
      "SalaryHistory":info['SalaryHistory']
    };

    return {
      _id: UserInformation._id?.toString() ?? null,
      HCAComplitInformation: decryptedInfo,
    };
  } catch (err: any) {
    console.error("Error fetching user info:", err);
    return null;
  }
};



export const UpdateClientComplitInformation = async (UserIdFromLocal: any, Info: any) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");
  const encryptedInfo = {
      "Phone No 1": encrypt(Info.phoneNo1),
      "Phone No 2": Info.phoneNo2 ? encrypt(Info.phoneNo2) : undefined,
      "Patient Full Name": Info.patientFullName,
      "Date of Birth": Info.dateOfBirth,
      "Age": Number(Info.age),
      "Address": Info.address,
      "Landmark": Info.landmark,
      "City": Info.city,
      "Pin Code": Info.pinCode,
      "State": Info.state || "Telangana", 
      "EmailId": encrypt(Info.emailId),
      "Client Aadhar No": encrypt(Info.clientAadharNo),
      "Client relation to patient": Info.clientRelationToPatient,
      "Alternative Client Contact": encrypt(Info.alternativeClientContact),
      "Mode of Pay": Info.modeOfPay,
      "Registration Rs.": Number(Info.registrationRs),
      "Advance paid Rs.": Number(Info.advancePaidRs),
      "Service Type": Info.serviceType,
      "Per day charge Rs": Number(Info.perDayChargeRs),
      "Invoice Cycle": Info.invoiceCycle,
      "Stay In": Info.stayIn ,
      "Long day": Info.longDay ,
      "Long Night": Info.longNight,
      "Service start D/M/Y": Info.serviceStartDate,
      "Service end D/M/Y": Info.serviceEndDate,
      "ProfilePic": Info.ProfilePic,
      "userType": Info.userType,
      "UserId": Info.UserId,
      "patientAadharNumber":Info.patientAadharNumber,
      
    };
    const result = await collection.updateOne(
      { "HCAComplitInformation.UserId": UserIdFromLocal },
      {
        $set: {
          HCAComplitInformation: encryptedInfo,
        },
      }
    );

    if (result.matchedCount === 0) {
      console.warn("No matching document found for the given UserId.");
      return null;
    }

    return result;
  } catch (err: any) {
    console.error("Error replacing HCAComplitInformation:", err);
    return null;
  }
};

export const UpdateHCAComplitInformation = async (UserIdFromLocal: any, Info: any) => {

  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");
 const encryptedInfo = { 
  
  "Title": Info.title || null,
  "First Name": Info.firstName ? encrypt(Info.firstName) : null,
  "LastName": Info.LastName || null,
  "Surname": Info.surname ? encrypt(Info.surname) : null,
  "Gender": Info.gender || null,
  "Date of Birth": Info.dateOfBirth || null,
  "Marital Status": Info.maritalStatus || null,

  
  "EmailId": Info.emailId ? encrypt(Info.emailId) : null,
  "Mobile Number": Info.mobileNumber ? encrypt(Info.mobileNumber) : null,

  
  "Aadhar Card No": Info.aadharCardNo ? encrypt(Info.aadharCardNo) : null,
  "PAN Number": Info.panNumber ? encrypt(Info.panNumber) : null,
  "Ration Card No": Info.rationCardNo ? encrypt(Info.rationCardNo) : null,
  "Voter ID No": Info.voterIdNo ? encrypt(Info.voterIdNo) : null,

"BankAccountHolderName":Info.BankAccountHolderName||"",
  "Permanent Address": Info.permanentAddress || null,
  "Current Address": Info.currentAddress || null,
  "City/Postcode Permanent": Info.cityPostcodePermanent || null,
  "City/Postcode Current": Info.cityPostcodeCurrent || null,

"Mother Name":Info.motherName||"",
"Father Name":Info.fatherName||"",
"Husband Name":Info.husbendName||'',

"Guardian":Info.Guardian||'',
  "Height": Info.height || null,
  "Weight": Info.weight || null,
  "Hair Colour": Info.hairColour || null,
  "Eye Colour": Info.eyeColour || null,
  "Complexion": Info.complexion || null,
  "Mole/Body Mark 1": Info.moleBodyMark1 || null,
  "Mole/Body Mark 2": Info.moleBodyMark2 || null,
  "Any Deformity": Info.anyDeformity || null,


  "Experience": Info.experience || null,
  "Professional Work 1": Info.professionalWork1 || null,
  "Professional Work 2": Info.professionalWork2 || null,
  "Professional Education": Info.professionalEducation || null,
  "Higher Education":   Info.professionalWork2|| null,
  "Higher Education Year Start": Info.higherEducationYearStart || null,
  "Higher Education Year End": Info.higherEducationYearEnd || null,
  "Professional Education Year Start": Info.professionalEducationYearStart || null,
  "Professional Education Year End": Info.professionalEducationYearEnd || null,
  "Registration Council": Info.registrationCouncil || null,
  "Registration No": Info.registrationNo || null,
  "Professional Skill": Info.ProfetionSkill || null,
  "Certified By": Info.certifiedBy || null,

  
  "Report Previous Health Problems": Info.reportPreviousHealthProblems || null,
  "Report Current Health Problems": Info.reportCurrentHealthProblems || null,


  "Reference 1 Name": Info.reference1Name || null,
  "Reference 1 Aadhar": Info.reference1Aadhar ? encrypt(Info.reference1Aadhar) : null,
  "Reference 1 Mobile": Info.reference1Mobile ? encrypt(Info.reference1Mobile) : null,
  "Reference 1 Address": Info.reference1Address || null,
  "Reference 1 Relationship": Info.reference1Relationship || null,

  "Reference 2 Name": Info.reference2Name || null,
  "Reference 2 Aadhar": Info.reference2Aadhar ? encrypt(Info.reference2Aadhar) : null,
  "Reference 2 Mobile": Info.reference2Mobile ? encrypt(Info.reference2Mobile) : null,
  "Reference 2 Address": Info.reference2Address || null,

 
  "Service Hours 12hrs": Info.serviceHours12hrs || false,
  "Service Hours 24hrs": Info.serviceHours24hrs || false,
  "Preferred Service": Info.preferredService || null,

  
  "PaymentService": Info.paymentService || null,
  // "BankAccountHolderName": Info.BankAccountHolderName ? encrypt(Info.BankAccountHolderName) : null,
  "Payment Bank Account Number": Info.paymentBankAccountNumber ? encrypt(Info.paymentBankAccountNumber) : null,
  "IFSC Code": Info.ifscCode ? encrypt(Info.ifscCode) : null,
  "Bank Branch Name": Info.Bankbranchname || null,
  "BankName": Info.paymentBankName || null,
  "Bank Branch Address": Info.bankBranchAddress || null,
  "Branch City": Info.Branchcity || null,
  "Branch State": Info.Branchstate || null,
  "Branch Pincode": Info.Branchpincode || null,


  "Languages": Info.languages || null,
  "Type": Info.type || null,
  "Specialties": Info.specialties || null,


  "userType": Info.userType || null,
  "UserId": Info.UserId || null,
  "DocumentSkipReason": Info.DocumentSkipReason || null,


  "ProfilePic": Info.Documents?.ProfilePic || null,
  "Documents": Info.Documents || {},
};

    const result = await collection.updateOne(
      { "HCAComplitInformation.UserId": UserIdFromLocal },
      {
        $set: {
          HCAComplitInformation: encryptedInfo,
        },
      }
    );

    if (result.matchedCount === 0) {
      console.warn("No matching document found for the given UserId.");
      return null;
    }

    return result;
  } catch (err: any) {
    console.error("Error replacing HCAComplitInformation:", err);
    return null;
  }
};

export const updateHCARegistration = async (
  userId: string,
  HCA: Partial<HCAInfo>
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (HCA.FirstName)
      updateData.FirstName = encrypt(HCA.FirstName);

    if (HCA.SurName)
      updateData.Surname = encrypt(HCA.SurName);

      if (HCA.LastName)
      updateData.LastName = encrypt(HCA.LastName);

    if (HCA.Gender)
      updateData.Gender = encrypt(HCA.Gender);

    if (HCA.DateOfBirth)
      updateData.DateOfBirth = encrypt(HCA.DateOfBirth);

    if (HCA.ContactNumber) {
      updateData.ContactNumber = encrypt(HCA.ContactNumber);
      updateData.phoneHash = hashValue(HCA.ContactNumber);
    }

    if (HCA.Email) {
      updateData.Email = encrypt(HCA.Email);
      updateData.emailHash = hashValue(HCA.Email.toLowerCase());
    }

    if (HCA.AadharNumber) {
      updateData.AadharNumber = encrypt(HCA.AadharNumber);
      updateData.aadharHash = hashValue(HCA.AadharNumber);
    }

    if (HCA.Password) {
      updateData.Password = hashValue(HCA.Password);
      updateData.PreviewPassword = encrypt(HCA.Password);
    }

    if (HCA.Location) updateData.Location = HCA.Location;
    if (HCA.CurrentStatus) updateData.CurrentStatus = HCA.CurrentStatus;
    if (HCA.StaffType) updateData.StaffType = HCA.StaffType;
    if (HCA.ClientNote) updateData.ClientNote = HCA.ClientNote;

  
    const result = await collection.updateOne(
      { userId: userId },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "User not found.",
      };
    }

    return {
      success: true,
      message: "Profile updated successfully.",
    };
  } catch (err: any) {
    console.error("Error in updateHCARegistration:", err);
    throw err;
  }
};

export const GetRegidterdUsers = async () => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");

    const RegistrationResult = await Collection.find().toArray();

    const safeUsers = RegistrationResult.map((user: any) => {
      const decryptedUser: any = {
        ...user,
        _id: user._id?.toString() ?? null,
      };

      for (const [key, value] of Object.entries(user)) {
        if (
          value &&
          typeof value === "object" &&
          "iv" in value &&
          "content" in value
        ) {
          try {
            decryptedUser[key] = decrypt(value as { iv: string; content: string });
          } catch (e) {
            console.warn(`Failed to decrypt field ${key} for user ${user._id}:`, e);
            decryptedUser[key] = value;
          }
        }
      }

      return decryptedUser;
    });

    return safeUsers;
  } catch (err: any) {
    console.error("Error in GetRegidterdUsers:", err);
    return [];
  }
};

export const GetRegidterdUsersForClient = async () => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");

    const RegistrationResult = await Collection.find().project({
      PreviewUserType: 1,
      userId: 1,
      CurrentStatus: 1,
    }).toArray();

    const safeUsers = RegistrationResult.map((user: any) => {
      const decryptedUser: any = {
        ...user,
        _id: user._id?.toString() ?? null,
      };

      for (const [key, value] of Object.entries(user)) {
        if (
          value &&
          typeof value === "object" &&
          "iv" in value &&
          "content" in value
        ) {
          try {
            decryptedUser[key] = decrypt(value as { iv: string; content: string });
          } catch (e) {
            console.warn(`Failed to decrypt field ${key} for user ${user._id}:`, e);
            decryptedUser[key] = value;
          }
        }
      }

      return decryptedUser;
    });

    return safeUsers;
  } catch (err: any) {
    console.error("Error in GetRegidterdUsers:", err);
    return [];
  }
};


export const GetRegidterdUsersForMathing = async (ImpId:any) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");

    const RegistrationResult = await Collection.find({ userId: ImpId }).toArray();

    const safeUsers = RegistrationResult.map((user: any) => {
      const decryptedUser: any = {
        ...user,
        _id: user._id?.toString() ?? null,
      };

      for (const [key, value] of Object.entries(user)) {
        if (
          value &&
          typeof value === "object" &&
          "iv" in value &&
          "content" in value
        ) {
          try {
            decryptedUser[key] = decrypt(value as { iv: string; content: string });
          } catch (e) {
            console.warn(`Failed to decrypt field ${key} for user ${user._id}:`, e);
            decryptedUser[key] = value;
          }
        }
      }

      return decryptedUser;
    });

    return safeUsers;
  } catch (err: any) {
    console.error("Error in GetRegidterdUsers:", err);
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
export const PostConfirmationInfo=async(HCPUserid:any,ClientId:any)=>{
try{
  const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Confimations");
    const PostResult=await Collection.insertOne({
      InformedHCPID:HCPUserid,
      InformedClientID:ClientId

    })
    return {
      success: true,
      message: "You registered successfully with Curate Digital AI",
      insertedId: PostResult.insertedId.toString(),
    };
}catch(err:any){

}
}





/* =========================================
   COMMON HELPERS
========================================= */



// Always calculate attendance date using India timezone.
const getIndiaDate = (date = new Date()) => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
};

const getCreatedAt = (date = new Date()) => {
  return date.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
};

const isValidDateString = (value: any) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const calculateDays = (fromDate: string, toDate: string) => {
  const start = new Date(`${fromDate}T00:00:00Z`);
  const end = new Date(`${toDate}T00:00:00Z`);

  return (
    Math.floor(
      (end.getTime() - start.getTime()) / 86400000
    ) + 1
  );
};

/* =========================================
   1. POST EMPLOYEE ATTENDANCE
   Present / Absent / Half Day / Leave
========================================= */


export const PostEmployeeAttendance = async (
  EmployInfo: any
) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const attendanceCollection = Db.collection("EmployeesAttendance");

    const {
      userId,
      userName,
      status,
      date,
      fromDate,
      toDate,
      location,
      Month,
      leaveType,
      leaveDescription
    } = EmployInfo;

    if (!userId || !userName || !status) {
      return {
        success: false,
        message: "Employee information is required."
      };
    }

    const DAILY_STATUSES = ["Present", "Absent", "Half Day"];

    /* =====================================
       DAILY ATTENDANCE FLOW
    ===================================== */

    if (status !== "Leave") {

      if (!DAILY_STATUSES.includes(status)) {
        return {
          success: false,
          message: "Invalid attendance status."
        };
      }

      if (!isValidDateString(date)) {
        return {
          success: false,
          message: "Invalid attendance date."
        };
      }

      // Present check-in must be for today.
      if (status === "Present" && date !== getIndiaDate()) {
        return {
          success: false,
          message: "Check-in is allowed only for today's attendance."
        };
      }

      /* =====================================
         CHECK EXISTING LEAVE REQUEST
      ===================================== */

      const existingLeave = await attendanceCollection.findOne({
        UserId: userId,
        Status: "Leave",
        ApprovalStatus: { $ne: "Rejected" },
        FromDate: { $lte: date },
        ToDate: { $gte: date }
      });

      if (existingLeave) {
        return {
          success: false,
          message:
            existingLeave.ApprovalStatus === "Approved"
              ? "You already have approved leave for this date. Attendance cannot be marked."
              : "You have a pending leave request for this date. Please wait for approval."
        };
      }

      /* =====================================
         CHECK DUPLICATE ATTENDANCE
      ===================================== */

      const exists = await attendanceCollection.findOne({
        UserId: userId,
        AttendanceDate: date,
        Status: { $in: DAILY_STATUSES }
      });

      if (exists) {
        return {
          success: false,
          message: "Attendance already marked for this date."
        };
      }

      /* =====================================
         GPS VALIDATION
      ===================================== */

      if (!location) {
        return {
          success: false,
          message: "Location is required to mark attendance."
        };
      }

      const {
        latitude,
        longitude,
        accuracy
      } = location;

      if (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        typeof accuracy !== "number" ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        !Number.isFinite(accuracy) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180 ||
        accuracy <= 0
      ) {
        return {
          success: false,
          message: "Invalid location data. Please try again."
        };
      }

      const now = new Date();

      /* =====================================
         PRESENT ATTENDANCE
      ===================================== */

      if (status === "Present") {

        const attendanceDocument = {
          UserId: userId,
          EmployeeName: userName,
          Status: "Present",

          AttendanceDate: date,
          Month: Month || date.slice(0, 7),

          Location: {
            Latitude: latitude,
            Longitude: longitude,
            Accuracy: accuracy,
            CapturedAt: now
          },

          CheckIn: {
            Time: now,
            Location: {
              Latitude: latitude,
              Longitude: longitude,
              Accuracy: accuracy
            }
          },

          Breaks: [],

          CheckOut: {
            Time: null
          },

          AttendanceState: "Working",

          TotalBreakMinutes: 0,
          TotalWorkingMinutes: 0,

          ApprovalStatus: "Approved",

          CreatedAt: getCreatedAt(now),
          City: EmployInfo.City || "Telangana"
        };

        const result = await attendanceCollection.insertOne(
          attendanceDocument
        );

        return {
          success: true,
          message: "Attendance marked successfully.",
          insertedId: result.insertedId.toString()
        };
      }

      /* =====================================
         ABSENT / HALF DAY
      ===================================== */

      const result = await attendanceCollection.insertOne({
        UserId: userId,
        EmployeeName: userName,
        Status: status,

        AttendanceDate: date,
        Month: Month || date.slice(0, 7),

        Location: {
          Latitude: latitude,
          Longitude: longitude,
          Accuracy: accuracy,
          CapturedAt: now
        },

        City: EmployInfo.City || "Telangana",
        ApprovalStatus: "Approved",
        CreatedAt: getCreatedAt(now)
      });

      return {
        success: true,
        message: `${status} attendance marked successfully.`,
        insertedId: result.insertedId.toString()
      };
    }

    /* =====================================
       LEAVE FLOW
    ===================================== */

    if (
      !isValidDateString(fromDate) ||
      !isValidDateString(toDate) ||
      fromDate > toDate
    ) {
      return {
        success: false,
        message: "Invalid leave date range."
      };
    }

    if (!["Casual", "Sick", "Other"].includes(leaveType)) {
      return {
        success: false,
        message: "Invalid leave type."
      };
    }

    if (
      leaveType === "Other" &&
      !leaveDescription?.trim()
    ) {
      return {
        success: false,
        message: "Please provide leave description."
      };
    }

    const totalDays = calculateDays(fromDate, toDate);

    if (leaveType === "Casual" && totalDays > 1) {
      return {
        success: false,
        message: "Casual leave can only be taken for one day."
      };
    }

    /* =====================================
       CHECK EXISTING ATTENDANCE
    ===================================== */

    const existingAttendance = await attendanceCollection.findOne({
      UserId: userId,
      Status: { $in: DAILY_STATUSES },
      AttendanceDate: {
        $gte: fromDate,
        $lte: toDate
      }
    });

    if (existingAttendance) {
      return {
        success: false,
        message:
          `Attendance is already marked on ${existingAttendance.AttendanceDate}. You cannot request leave for this date.`
      };
    }

    /* =====================================
       BLOCK OVERLAPPING LEAVE REQUESTS
       Pending and Approved only.
       Rejected leaves are ignored.
    ===================================== */

    const overlappingLeave = await attendanceCollection.findOne({
      UserId: userId,
      Status: "Leave",
      ApprovalStatus: { $ne: "Rejected" },

      FromDate: { $lte: toDate },
      ToDate: { $gte: fromDate }
    });

    if (overlappingLeave) {
      return {
        success: false,
        message:
          "A leave request already exists for the selected dates. Please check your existing leave status."
      };
    }

    /* =====================================
       INSERT LEAVE
    ===================================== */

    const now = new Date();

    const leaveResult = await attendanceCollection.insertOne({
      UserId: userId,
      EmployeeName: userName,

      Status: "Leave",

      FromDate: fromDate,
      ToDate: toDate,

      City: EmployInfo.City || "Telangana",
      AttendanceDate: fromDate,

      leaveType: leaveType,
      Description: leaveDescription || "",

      TotalDays: totalDays,

      ApprovalStatus: "Pending",

      Month: Month || fromDate.slice(0, 7),

      ApprovedBy: null,
      ApprovedAt: null,

      CreatedAt: getCreatedAt(now)
    });

    return {
      success: true,
      message: "Leave request sent for manager approval.",
      daysRequested: totalDays,
      insertedId: leaveResult.insertedId.toString()
    };

  } catch (err: any) {

    console.error(
      "PostEmployeeAttendance Error:",
      err
    );

    if (err?.code === 11000) {
      return {
        success: false,
        message:
          "Attendance already exists for this employee on this date."
      };
    }

    return {
      success: false,
      message: "Failed to submit attendance or leave request."
    };
  }
};


/* =========================================
   2. START EMPLOYEE BREAK
   Multiple breaks supported
========================================= */

export const StartEmployeeBreak = async (
  userId: string
) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required."
      };
    }
    const Cluster=await clientPromise
   const Db = Cluster.db("CurateInformation");
    const collection = Db.collection("EmployeesAttendance");
  

    const today = getIndiaDate();
    const now = new Date();

    /*
      Atomic MongoDB update.

      Only an employee currently in Working
      state can start a break.

      BreakNumber is calculated inside MongoDB,
      avoiding duplicate numbering during concurrent requests.
    */

    const result = await collection.updateOne(
      {
        UserId: userId,
        AttendanceDate: today,
        Status: "Present",
        AttendanceState: "Working",
        "CheckOut.Time": null
      },
      [
        {
          $set: {
            Breaks: {
              $concatArrays: [
                { $ifNull: ["$Breaks", []] },
                [
                  {
                    BreakNumber: {
                      $add: [
                        {
                          $size: {
                            $ifNull: ["$Breaks", []]
                          }
                        },
                        1
                      ]
                    },
                    StartTime: { $literal: now },
                    EndTime: null,
                    DurationMinutes: 0
                  }
                ]
              ]
            },
            AttendanceState: "OnBreak"
          }
        }
      ] as any
    );

    if (result.modifiedCount === 0) {
      return {
        success: false,
        message:
          "Cannot start break. You are not currently working or have already started a break."
      };
    }

    return {
      success: true,
      message: "Break started successfully."
    };

  } catch (err: any) {

    console.error("StartEmployeeBreak Error:", err);

    return {
      success: false,
      message: "Unable to start break."
    };
  }
};

/* =========================================
   3. END EMPLOYEE BREAK
   Resume Work
========================================= */

export const EndEmployeeBreak = async (
  userId: string
) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required."
      };
    }

     const Cluster=await clientPromise
   const Db = Cluster.db("CurateInformation");
    const collection = Db.collection("EmployeesAttendance");

    const today = getIndiaDate();

    const attendance = await collection.findOne({
      UserId: userId,
      AttendanceDate: today,
      Status: "Present",
      AttendanceState: "OnBreak",
      "CheckOut.Time": null
    });

    if (!attendance) {
      return {
        success: false,
        message: "No active break found."
      };
    }

    const breaks = attendance.Breaks || [];

    const activeIndex = breaks.findIndex(
      (item: any) => item.EndTime == null
    );

    if (activeIndex === -1) {
      return {
        success: false,
        message: "No active break found."
      };
    }

    const now = new Date();

    const startTime = new Date(
      breaks[activeIndex].StartTime
    );

    if (
      Number.isNaN(startTime.getTime()) ||
      startTime.getTime() > now.getTime()
    ) {
      return {
        success: false,
        message: "Invalid break start time."
      };
    }

    const durationMinutes = Math.floor(
      (now.getTime() - startTime.getTime()) / 60000
    );

    /*
      Update only the active break.

      The filter prevents a second request from
      completing the same break again.
    */

    const result = await collection.updateOne(
      {
        _id: attendance._id,
        AttendanceState: "OnBreak",
        [`Breaks.${activeIndex}.EndTime`]: null
      },
      {
        $set: {
          [`Breaks.${activeIndex}.EndTime`]: now,

          [`Breaks.${activeIndex}.DurationMinutes`]:
            durationMinutes,

          AttendanceState: "Working"
        },

        $inc: {
          TotalBreakMinutes: durationMinutes
        }
      }
    );

    if (result.modifiedCount === 0) {
      return {
        success: false,
        message: "Break already completed. Please refresh."
      };
    }

    return {
      success: true,
      message: `Break completed successfully. Duration: ${durationMinutes} minutes.`,
      durationMinutes
    };

  } catch (err: any) {

    console.error("EndEmployeeBreak Error:", err);

    return {
      success: false,
      message: "Unable to end break."
    };
  }
};

/* =========================================
   4. EMPLOYEE CHECKOUT
   No GPS required
========================================= */

export const CheckoutEmployee = async (
  userId: string
) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required."
      };
    }

    const Cluster=await clientPromise
   const Db = Cluster.db("CurateInformation");
    const collection = Db.collection("EmployeesAttendance");

    const today = getIndiaDate();
    const now = new Date();

    const attendance = await collection.findOne({
      UserId: userId,
      AttendanceDate: today,
      Status: "Present",
      AttendanceState: "Working",
      "CheckOut.Time": null
    });

    if (!attendance) {
      return {
        success: false,
        message:
          "You must be checked in and not on an active break to checkout."
      };
    }

    const checkInTime = new Date(
      attendance.CheckIn?.Time
    );

    if (
      Number.isNaN(checkInTime.getTime()) ||
      checkInTime.getTime() > now.getTime()
    ) {
      return {
        success: false,
        message: "Invalid check-in time."
      };
    }

    // Total elapsed time.
    const totalDuration = Math.floor(
      (now.getTime() - checkInTime.getTime()) / 60000
    );

    // Total completed break time.
    const totalBreakMinutes = Number(
      attendance.TotalBreakMinutes || 0
    );

    // Net working time.
    const totalWorkingMinutes = Math.max(
      0,
      totalDuration - totalBreakMinutes
    );

    /*
      Atomic checkout.

      If another request checks out first,
      this update will not modify the record.
    */

    const result = await collection.updateOne(
      {
        _id: attendance._id,
        AttendanceState: "Working",
        "CheckOut.Time": null
      },
      {
        $set: {
          "CheckOut.Time": now,

          AttendanceState: "CheckedOut",

          TotalBreakMinutes: totalBreakMinutes,

          TotalWorkingMinutes: totalWorkingMinutes
        }
      }
    );

    if (result.modifiedCount === 0) {
      return {
        success: false,
        message: "Checkout already completed or attendance changed."
      };
    }

    const hours = Math.floor(
      totalWorkingMinutes / 60
    );

    const minutes = totalWorkingMinutes % 60;

    return {
      success: true,
      message:
        `Checkout successful. Working time: ${hours}h ${minutes}m.`,

      totalDurationMinutes: totalDuration,
      totalBreakMinutes,
      totalWorkingMinutes
    };

  } catch (err: any) {

    console.error("CheckoutEmployee Error:", err);

    return {
      success: false,
      message: "Unable to checkout."
    };
  }
};

/* =========================================
   5. GET TODAY'S EMPLOYEE ATTENDANCE
========================================= */

export const GetTodayAttendance = async (
  userId: string
) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required."
      };
    }
     const Cluster=await clientPromise
   const Db = Cluster.db("CurateInformation");
    const collection = Db.collection("EmployeesAttendance");

    const today = getIndiaDate();

    const attendance = await collection.findOne({
      UserId: userId,
      AttendanceDate: today
    });

    if (!attendance) {
      return {
        success: true,
        data: null
      };
    }

    return {
      success: true,
      data: JSON.parse(
        JSON.stringify(attendance)
      )
    };

  } catch (err: any) {

    console.error("GetTodayAttendance Error:", err);

    return {
      success: false,
      message: "Unable to fetch today's attendance."
    };
  }
};






export const GetNotificationsInformation=async()=>{
  try{
    const Cluster=await clientPromise
   const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Notifications");
     const Notifications = await Collection.find().toArray();
      const PlainNotifications = Notifications.map(each => ({
  ...each,
  _id: each._id.toString(),
}));
  
     return PlainNotifications
  }catch(err:any){

  }
}





export const GetInformedUsers=async()=>{
  try{
    const Cluster=await clientPromise
   const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Confimations");
     const RegistrationResult = await Collection.find().toArray();
     const plainHCPs = RegistrationResult.map(hcp => ({
  ...hcp,
  _id: hcp._id.toString(),
}));
     return plainHCPs
  }catch(err:any){

  }
}

export const GetUsersFullInfo = async () => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("CompliteRegistrationInformation");

    const RegistrationResult = await Collection.find().toArray();

   
    const safeDecrypt = (fieldValue: any) => {
      try {
        if (!fieldValue) return undefined;

        if (typeof fieldValue === "object" && fieldValue.iv && fieldValue.content) {
          return decrypt(fieldValue);
        }

    
        return fieldValue;
      } catch (error) {
        console.warn("Decryption failed, returning raw value:", fieldValue);
        return fieldValue;
      }
    };


    const safeUsers: any = RegistrationResult.map((user: any) => {
  const info: any = user.HCAComplitInformation || {};

  return {
    ...user,
    _id: user._id.toString(),
    HCAComplitInformation: {
      ...info,
      "HCPFirstName":safeDecrypt(info["First Name"]),
      "HCPContactNumber":safeDecrypt(info["Mobile Number"]),
      "HCPEmail":safeDecrypt(info["EmailId"]),
      "HCPSurName":safeDecrypt(info["Surname"]),
      "HCPLastName":info["LastName"] ,
      "HCPAdharNumber": safeDecrypt(info["Aadhar Card No"]),
      "Phone No 1": safeDecrypt(info["Phone No 1"]),
      "Phone No 2": safeDecrypt(info["Phone No 2"]),
      "Email Id": safeDecrypt(info["Email Id"]),
      "Client Aadhar No": safeDecrypt(info["Client Aadhar No"]),
      "Patient Aadhar Number": safeDecrypt(info["Patient Aadhar Number"]),
      "Alternative Client Contact": safeDecrypt(info["Alternative Client Contact"]),
    },
  };
});


    return safeUsers;
  } catch (err: any) {
    console.error("Error fetching users:", err);
    return [];
  }
};
export const GetUsersFullInfoForMissingDocuments = async () => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("CompliteRegistrationInformation");

    const RegistrationResult = await Collection.find(
      {},
      {
        projection: {
          _id: 0,
          "HCAComplitInformation.UserId": 1,
          "HCAComplitInformation.Documents": 1,
        },
      }
    ).toArray();

    return RegistrationResult;
  } catch (err: any) {
    console.error("Error fetching users:", err);
    return [];
  }
};

export const GetHCPProfilePic = async (ImpUserId:any) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("CompliteRegistrationInformation");

    const RegistrationResult = await Collection.find(
      {"HCAComplitInformation.UserId":ImpUserId},
      {
        projection: {
          _id: 0,
          "HCAComplitInformation.UserId": 1,
          "HCAComplitInformation.Documents.ProfilePic": 1,
        },
      }
    ).toArray();

    return RegistrationResult;
  } catch (err: any) {
    console.error("Error fetching users:", err);
    return [];
  }
};
export const GetUsersFullInfoForRepleament = async () => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("CompliteRegistrationInformation");

    const RegistrationResult = await Collection.find(
      {},
      {
        projection: {
             "HCAComplitInformation.UserId": 1,
            "HCAComplitInformation.PaymentforStaff": 1,
         
          _id: 0,
        },
      }
    ).toArray();

    return RegistrationResult;
  } catch (err) {
    console.error("Error fetching users:", err);
    return [];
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


export const PostHostelAttendence = async (
  UserId: string,
  Name: string,
  UpdatedStatus: string,
  ArguDate:any
) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const collection = Db.collection("HostelAttendence");

   
 

    const userDoc = await collection.findOne({ UserId });

    if (userDoc) {
      const alreadyMarked = userDoc.attendance?.some(
        (a: any) => a.date === ArguDate
      );

      if (alreadyMarked) {
        return {
          success: false,
          warning: true,
          message: "Attendance already marked for today",
        };
      }

  
      // await collection.updateOne(
      //   { UserId },
      //   {
      //     $set: { updatedAt: new Date() },
      //     $push: {
      //       attendance: {
      //         date: ArguDate,
      //         HcpStatus:UpdatedStatus==="Pending"?true:false,
      //         AdminStaus:false,
      //         status: UpdatedStatus,
      //       }as any,
      //     },
      //   }
      // );

      // return {
      //   success: true,
      //   message: "Attendance added successfully",
      // };
    }


    await collection.insertOne({
      UserId,
      Name,
      attendance: [
        {
          date: ArguDate,
          HcpStatus: UpdatedStatus === "Pending" ? true : false,
          AdminStaus: false,
          status: UpdatedStatus,
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return {
      success: true,
      message: "User created and attendance marked",
    };
  } catch (err: any) {
    console.error("UpdateHostelAttendence Error:", err);
    return {
      success: false,
      message: err.message || "Failed to update attendance",
    };
  }
};


export const UpdateHostelAttendence = async (
  UserId: string,
  Name: string,
  UpdatedStatus: string,
  ArguDate: string
) => {
  try {
    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("HostelAttendence");

    const todayAttendance = {
      date: ArguDate,
      status: UpdatedStatus,
      AdminStatus: UpdatedStatus === "Present"?true:false,
      markedAt: new Date(),
    };

    const userDoc = await collection.findOne({ UserId });


    if (!userDoc) {
      await collection.insertOne({
        UserId,
        Name,
        attendance: [todayAttendance],
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      return {
        success: true,
        message: "Attendance created for new user",
      };
    }


    const hasTodayAttendance = userDoc.attendance?.some(
      (a: any) => a.date === ArguDate
    );

 
    if (hasTodayAttendance) {
      await collection.updateOne(
        {
          UserId,
          "attendance.date": ArguDate,
        },
        {
          $set: {
            "attendance.$.status": UpdatedStatus,
            "attendance.$.AdminStatus": UpdatedStatus === "Present"?true:false,
            "attendance.$.markedAt": new Date(),
            updatedAt: new Date(),
          },
        }
      );

      return {
        success: true,
        message: "Attendance updated successfully",
      };
    }

   
    await collection.updateOne(
      { UserId },
      {
        $push: { attendance: todayAttendance }as any,
        $set: { updatedAt: new Date() },
      }
    );

    return {
      success: true,
      message: "Attendance added for today",
    };
  } catch (err: any) {
    console.error("UpdateHostelAttendence Error:", err);
    return {
      success: false,
      message: err.message || "Failed to update attendance",
    };
  }
};


export const UpdateWholeTeamHostelAttendence = async (
  teamUsers: {
    UserId: string;
    Name: string;
    UpdatedStatus: string;
  }[],
  ArguDate: string
) => {
  try {
    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("HostelAttendence");

    // ⚠️ 0️⃣ PRE-CHECK: Attendance already exists for this date
    const alreadyExists = await collection.findOne({
      "attendance.date": ArguDate,
    });

    if (alreadyExists) {
      return {
        success: false,
        warning: true,
        message: "Attendance already marked for selected date",
      };
    }

    // 1️⃣ Update existing attendance (safe even if none exist)
    const updateOps = teamUsers.map((user) => ({
      updateOne: {
        filter: {
          UserId: user.UserId,
          "attendance.date": ArguDate,
        },
        update: {
          $set: {
            "attendance.$.status": user.UpdatedStatus,
            "attendance.$.AdminStatus":
              user.UpdatedStatus === "Present",
            "attendance.$.markedAt": new Date(),
            updatedAt: new Date(),
          },
        },
      },
    }));

    // 2️⃣ Insert new attendance
    const insertOps:any = teamUsers.map((user) => ({
      updateOne: {
        filter: {
          UserId: user.UserId,
          attendance: {
            $not: { $elemMatch: { date: ArguDate } },
          },
        },
        update: {
          $push: {
            attendance: {
              date: ArguDate,
              status: user.UpdatedStatus,
              AdminStatus: user.UpdatedStatus === "Present",
              markedAt: new Date(),
            },
          },
          $set: { updatedAt: new Date() },
          $setOnInsert: {
            UserId: user.UserId,
            Name: user.Name,
            createdAt: new Date(),
          },
        },
        upsert: true,
      },
    }));

    await collection.bulkWrite(updateOps);
    await collection.bulkWrite(insertOps);

    return {
      success: true,
      message: "Attendance marked for whole team",
    };
  } catch (err: any) {
    console.error("UpdateWholeTeamHostelAttendence Error:", err);
    return {
      success: false,
      message: err.message || "Bulk attendance update failed",
    };
  }
};





export const GetHostelAttendenceData = async () => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const collection = Db.collection("HostelAttendence");

    const data = await collection
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

   
    const formattedData = data.map((doc: any) => ({
      _id: doc._id.toString(),
      UserId: doc.UserId,
      Name: doc.Name,
      attendance: doc.attendance || [],
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    }));

    return {
      success: true,
      data: formattedData,
    };
  } catch (err: any) {
    console.error("GetHostelAttendenceData Error:", err);
    return {
      success: false,
      message: err.message || "Failed to fetch attendance data",
      data: [],
    };
  }
};



export const UpdateUserVerificationstatus = async (UserId: string, UpdatedStatus: string) => {
  try {
    const Cluster = await clientPromise
    const Db = Cluster.db("CurateInformation")
    const Collection = Db.collection("Registration")
    const UpdateVerificationStatus = await Collection.updateOne(
      { userId: UserId }, {
      $set: {
        VerificationStatus: UpdatedStatus
      }
    }
    )
    if (UpdateVerificationStatus.modifiedCount === 0) {
      return { success: false, message: 'Internal Error Try Again!' };
    }

    return { success: true, message: 'Verification Status updated successfully.' };
  } catch (err: any) {
    return err
  }
}

export const UpdateDocumentFollowUpStatus = async (
  UserId: string,
  data: Record<string, any>
) => {
  try {
  

    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");

    const updateFields = {
      userId: UserId, 
      FirstName: data.FirstName,
      DocumentSkipReason: String(data.DocumentSkipReason ?? ""),
      followTime: String(data.followTime ?? ""),
      followDate: String(data.followDate ?? ""),
      RemainderDate: String(data.followDate ?? ""),
      RemainderTime: String(data.followTime ?? "")
    };

    const result = await Collection.updateOne(
      { userId: UserId },
      { $set: updateFields },
      { upsert: true } 
    );

    if (result.upsertedCount > 0) {
      return { success: true, message: "New user created successfully!" };
    }

    return { success: true, message: "User updated successfully!" };

  } catch (error: any) {
    return { success: false, message: error.message };
  }
};

export const UpdateClientInformation = async (
  UserId: string,
  data: any
) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");
    const { _id, ...safeData } = data;
    const result = await Collection.updateOne(
      { userId: UserId },
      {
        $set: {
          ...safeData,
          userId: UserId,        
          updatedAt: new Date(), 
        },
      }
    );

    if (result.matchedCount === 0) {
      return { success: false, message: "User not found" };
    }

    return { success: true, message: "Profile updated successfully" };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
};


export const UpdateDocumentFollowUpStatusInFullInfo = async (
  UserId: string,
  data: Record<string, any>
) => {
  try {
   
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("CompliteRegistrationInformation");

    const updateFields = {
      DocumentSkipReason: String(data.DocumentSkipReason ?? ""),
      followTime: String(data.followTime ?? ""),
      followDate: String(data.followDate ?? "")
    };

    const result = await Collection.updateOne(
      { "HCAComplitInformation.UserId": UserId },
      { $set: {"HCAComplitInformation.DocumentSkipReason":updateFields.DocumentSkipReason,
        "HCAComplitInformation.followDate":updateFields.followDate,
        "HCAComplitInformation.followTime":updateFields.followTime,
      } }
    );

    if (result.matchedCount === 0) {
      return { success: false, message: "User not found!" };
    }

    return { success: true, message: "Created or Updated successfully!" };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
};




export const UpdateUserEmailVerificationstatus = async (UserId: string, UpdatedStatus: string) => {
  try {
    const Cluster = await clientPromise
    const Db = Cluster.db("CurateInformation")
    const Collection = Db.collection("Registration")
    const UpdateVerificationStatus = await Collection.updateOne(
      { userId: UserId }, {
      $set: {
        EmailVerification: UpdatedStatus==="Verified"?true:false,
        
      }
    }
    )
    if (UpdateVerificationStatus.modifiedCount === 0) {
      return { success: false, message: 'Internal Error Try Again!' };
    }

    return { success: true, message: 'Verification Status updated successfully.' };
  } catch (err: any) {
    return err
  }
}



export const UpdatedClientPriority = async (
  UserId: string,
  UpdatedStatus: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const result = await collection.updateOne(
      { userId: UserId }, 
      {
        $set: {
          ClientPriority: UpdatedStatus, 
        
        },
      },
      {
        upsert: true, 
      }
    );

   
    if (result.upsertedCount > 0) {
      return {
        success: true,
        message: "Client priority created successfully.",
      };
    }

    
    if (result.modifiedCount > 0) {
      return {
        success: true,
        message: "Client priority updated successfully.",
      };
    }

    
    return {
      success: true,
      message: "Client priority already up to date.",
    };
  } catch (err: any) {
    console.error("UpdatedClientPriority Error:", err);
    return {
      success: false,
      message: "Internal server error",
    };
  }
};
export const UpdatedServiceArea = async (
  UserId: string,
  UpdatedStatus: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const result = await collection.updateOne(
      { userId: UserId }, 
      {
        $set: {
          Source: UpdatedStatus, 
        
        },
      },
      {
        upsert: true, 
      }
    );

   
    if (result.upsertedCount > 0) {
      return {
        success: true,
        message: "Client priority created successfully.",
      };
    }

    
    if (result.modifiedCount > 0) {
      return {
        success: true,
        message: "Client priority updated successfully.",
      };
    }

    
    return {
      success: true,
      message: "Client priority already up to date.",
    };
  } catch (err: any) {
    console.error("UpdatedClientPriority Error:", err);
    return {
      success: false,
      message: "Internal server error",
    };
  }
};
export const UpdatedPreviewUserType= async (
  UserId: string,
  UpdatedStatus: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const result = await collection.updateOne(
      { userId: UserId }, 
      {
        $set: {
          PreviewUserType: UpdatedStatus, 
        
        },
      },
      {
        upsert: true, 
      }
    );

   
    if (result.upsertedCount > 0) {
      return {
        success: true,
        message: "Client priority created successfully.",
      };
    }

    
    if (result.modifiedCount > 0) {
      return {
        success: true,
        message: "Client priority updated successfully.",
      };
    }

    
    return {
      success: true,
      message: "Client priority already up to date.",
    };
  } catch (err: any) {
    console.error("UpdatedClientPriority Error:", err);
    return {
      success: false,
      message: "Internal server error",
    };
  }
};

export const UpdatedUserJoingDate = async (
  UserId: string,
  UpdatedStatus: string
) => {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("Registration");

    const result = await collection.updateOne(
      { userId: UserId }, 
      {
        $set: {

          LeadDate: new Date(UpdatedStatus).toISOString().split("T")[0],
          createdAt: new Date(UpdatedStatus).toISOString().split("T")[0],

        },
      },
      {
        upsert: true, 
      }
    );

   
    if (result.upsertedCount > 0) {
      return {
        success: true,
        message: "Client priority created successfully.",
      };
    }

    
    if (result.modifiedCount > 0) {
      return {
        success: true,
        message: "Client priority updated successfully.",
      };
    }

    
    return {
      success: true,
      message: "Client priority already up to date.",
    };
  } catch (err: any) {
    console.error("UpdatedClientPriority Error:", err);
    return {
      success: false,
      message: "Internal server error",
    };
  }
};

export const UpdateUserCurrentstatus = async (
  UserId: string,
  UpdatedStatus: string
) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");

    const RegistrationCollection = Db.collection("Registration");
    const CompliteCollection = Db.collection("CompliteRegistrationInformation");

   
    const updateRegistration = await RegistrationCollection.updateOne(
      { userId: UserId },
      {
        $set: {
          CurrentStatus: UpdatedStatus,
          UpdatedAt: new Date(),
        },
      }
    );

    if (updateRegistration.matchedCount === 0) {
      return {
        success: false,
        message: "User not found in Registration collection",
      };
    }


    const updateComplite = await CompliteCollection.updateOne(
      { "HCAComplitInformation.UserId": UserId },
      {
        $set: {
          "HCAComplitInformation.CurrentStatus": UpdatedStatus,
          "HCAComplitInformation.UpdatedAt": new Date(),
        },
        $unset: {
          "HCAComplitInformation.Status": "",
        },
        $setOnInsert: {
          "HCAComplitInformation.UserId": UserId,
          CreatedAt: new Date(),
        },
      },
      {
        upsert: true,
      }
    );


    return {
      success: true,
      message:
        updateComplite.upsertedCount === 1
          ? "User status created and updated successfully"
          : "User status updated successfully",
    };
  } catch (err: any) {
    console.error("UpdateUserCurrentstatus Error:", err);
    return {
      success: false,
      message: "Failed to update user current status",
    };
  }
};
export const updateExpense = async (
  userId: string,
  dueAmount: number,
  importedEmail: string,
  Transactions: any[],
  currentMonth: string
) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required",
      };
    }
    

    if (!importedEmail) {
      return {
        success: false,
        message: "Session Expired. Please log in again.",
      }
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const completeCollection = db.collection(
      "CompliteRegistrationInformation"
    );

   

    const existingMonth = await completeCollection.findOne({
      "HCAComplitInformation.UserId": userId,
      "HCAComplitInformation.MonthlyExpenses.Month": currentMonth,
    });

    let result;

   if (existingMonth) {
  result = await completeCollection.updateOne(
    {
      "HCAComplitInformation.UserId": userId,
      "HCAComplitInformation.MonthlyExpenses.Month": currentMonth,
    },
    {
      $set: {
        "HCAComplitInformation.MonthlyExpenses.$.DueAmounts": dueAmount,
        "HCAComplitInformation.MonthlyExpenses.$.LastDueAmountsUpdatedBy":
          importedEmail,
        "HCAComplitInformation.MonthlyExpenses.$.LastDueAmountsUpdatedAt":
          new Date(),
      },
      $push: {
        "HCAComplitInformation.MonthlyExpenses.$.Transactions": {
          $each: Transactions,
        } as any,
      },
    }
  );
} else {
      result = await completeCollection.updateOne(
        {
          "HCAComplitInformation.UserId": userId,
        },
        {
          $push: {
            "HCAComplitInformation.MonthlyExpenses": {
              Month: currentMonth,
              DueAmounts: [dueAmount] as any,
              Transactions,
              LastDueAmountsUpdatedBy: importedEmail,
              LastDueAmountsUpdatedAt: new Date(),
            } as any,
          },
          $setOnInsert: {
            "HCAComplitInformation.UserId": userId,
            createdAt: new Date(),
          },
        },
        {
          upsert: true,
        }
      );
    }

    if (result.upsertedCount > 0) {
      return {
        success: true,
        message: "Expense record created successfully",
      };
    }

    if (result.modifiedCount > 0) {
      return {
        success: true,
        message: "Expense updated successfully",
      };
    }

    return {
      success: true,
      message: "No changes detected",
    };
  } catch (error) {
    console.error("updateExpense error:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });

    return {
      success: false,
      message: "Internal server error while updating expense",
    };
  }
};
export const UpdatePaymentForStaff = async (
  UserId: string,
  ImpPrice: string
) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");

    const CompliteCollection = Db.collection("CompliteRegistrationInformation");

  

    const updateComplite = await CompliteCollection.updateOne(
      { "HCAComplitInformation.UserId": UserId },
      {
        $set: {
          "HCAComplitInformation.PaymentforStaff": ImpPrice,
         
        }
      }
    );


    return {
      success: true,
      message:"HCP Payment updated successfully",
    };
  } catch (err: any) {
    console.error("UpdateUserCurrentstatus Error:", err);
    return {
      success: false,
      message: "Failed to update user current status",
    };
  }
};

export const UpdateUserCurrentstatusInHCPView = async (
  UserId: string,
  UpdatedStatus: string,
  ImpValue: any
) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");

    const RegistrationCollection = Db.collection("Registration");
    const CompliteCollection = Db.collection("CompliteRegistrationInformation");

   
 const updateRegistration = await RegistrationCollection.updateOne(
  { userId: UserId },
  {
    $set: {
      CurrentStatus: UpdatedStatus,
      UpdatedAt: new Date(),
    },
    $push: {
      StatusHistory: {
        Date: new Date().toLocaleDateString("en-IN"),
        UpdatedBy: ImpValue,
      },
    }as any,
  }
);

    if (updateRegistration.matchedCount === 0) {
      return {
        success: false,
        message: "User not found in Registration collection",
      };
    }


    const updateComplite = await CompliteCollection.updateOne(
  { "HCAComplitInformation.UserId": UserId },
  {
    $set: {
      "HCAComplitInformation.CurrentStatus": UpdatedStatus,
      "HCAComplitInformation.UpdatedAt": new Date(),
    },
    ...(UpdatedStatus !== "Active" && {
      $unset: {
        "HCAComplitInformation.Status": "",
      },
    }),
  },
  {
    upsert: true,
  }
);

    return {
      success: true,
      message:
        updateComplite.upsertedCount === 1
          ? "User status created and updated Successfully"
          : "User status updated Successfully",
    };
  } catch (err: any) {
    console.error("UpdateUserCurrentstatus Error:", err);
    return {
      success: false,
      message: "Failed to update user current status",
    };
  }
};







export const UpdateUserContactVerificationstatus = async (UserId: string,ContactStatus:String) => {
  try {
    const Cluster = await clientPromise
    const Db = Cluster.db("CurateInformation")
    const Collection = Db.collection("Registration")
    const UpdateVerificationStatus = await Collection.updateOne(
      { userId: UserId }, {
      $set: {
        ClientStatus:ContactStatus
      }
    }
    )
    if (UpdateVerificationStatus.modifiedCount === 0) {
      return { success: false, message: "Unable to process the request. Please check the client's status — they may already be marked as Lost." };
    }

    return { success: true, message: 'Verification Status updated Successfully.' };
  } catch (err: any) {
    console.log("get----",err)
    return err
  }
}

export const UpdateClientStatusinCallEnquiry = async (
  UserId: string,
  ContactStatus: string
) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");

    const isPatient =
      ContactStatus === "Converted" ||
      ContactStatus === "Waiting List" ||
      ContactStatus === "Lost";

    const result = await Collection.updateOne(
      { userId: UserId },
      {
        $set: {
          ClientStatus: ContactStatus,
          userType: isPatient ? "patient" : "CallEnquiry",
        },
      }

      ,
      { upsert: true } 
    );

    if (!result.acknowledged) {
      return { success: false, message: "Internal Error Try Again!" };
    }

    return {
      success: true,
      message: result.upsertedCount
        ? "ClientStatus added Successfully."
        : "ClientStatus updated Successfully.",
    };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
};


  export const UpdateHCAnstatus = async (
    ImpUserId: any,
    AvailableStatus: string
  ) => {
    try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");

    const RegistrationCollection = Db.collection("Registration");
    const CompliteCollection = Db.collection("CompliteRegistrationInformation");

   
    const updateRegistration = await RegistrationCollection.updateOne(
      { userId: ImpUserId },
      {
        $set: {
          CurrentStatus: AvailableStatus,
          UpdatedAt: new Date(),
        },
      }
    );

    if (updateRegistration.matchedCount === 0) {
      return {
        success: false,
        message: "User not found in Registration collection",
      };
    }


    const updateComplite = await CompliteCollection.updateOne(
  { "HCAComplitInformation.UserId": ImpUserId },
  {
    $set: {
      "HCAComplitInformation.CurrentStatus": AvailableStatus,
      "HCAComplitInformation.UpdatedAt": new Date(),
    },
    ...(AvailableStatus !== "Active" && {
      $unset: {
        "HCAComplitInformation.Status": "",
      },
    }),
  },
  {
    upsert: true,
  }
);

    return {
      success: true,
      message:
        updateComplite.upsertedCount === 1
          ? "User status created and updated Successfully"
          : "User status updated Successfully",
    };
  } catch (err: any) {
    console.error("UpdateUserCurrentstatus Error:", err);
    return {
      success: false,
      message: "Failed to update user current status",
    };
  }
  };

    export const UpdateHCAnstatusInDeplyoment = async (
    UserId: any,
    AvailableStatus: string
  ) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");

    const RegistrationCollection = Db.collection("Registration");
    const CompliteCollection = Db.collection("CompliteRegistrationInformation");

   
    const updateRegistration = await RegistrationCollection.updateOne(
      { userId: UserId },
      {
        $set: {
          CurrentStatus: AvailableStatus,
          UpdatedAt: new Date(),
        },
      }
    );

    if (updateRegistration.matchedCount === 0) {
      return {
        success: false,
        message: "User not found in Registration collection",
      };
    }


    const updateComplite = await CompliteCollection.updateOne(
  { "HCAComplitInformation.UserId": UserId },
  {
    $set: {
      "HCAComplitInformation.CurrentStatus": AvailableStatus,
      "HCAComplitInformation.UpdatedAt": new Date(),
    },
    ...(AvailableStatus !== "Active" && {
      $unset: {
        "HCAComplitInformation.Status": "",
      },
    }),
  },
  {
    upsert: true,
  }
);

    return {
      success: true,
      message:
        updateComplite.upsertedCount === 1
          ? "User status created and updated Successfully"
          : "User status updated Successfully",
    };
  } catch (err: any) {
    console.error("UpdateUserCurrentstatus Error:", err);
    return {
      success: false,
      message: "Failed to update user current status",
    };
  }
  };


export const DeleteHCAStatus = async (UserId: string) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const Collection = Db.collection("Registration");

    const UpdateStatus = await Collection.updateOne(
      { userId: UserId },
      {
        $set: {
          Status: ""  
        }
      }
    );

    if (UpdateStatus.modifiedCount === 0) {
      return { success: false, message: "Internal Error Try Again!" };
    }

    return { success: true, message: "Status deleted Successfully." };
  } catch (err: any) {
    return err;
  }
};


export const UpdateHCAnstatusInFullInformation = async (Userid: string,) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const collection = Db.collection("CompliteRegistrationInformation");
const Try:any="Assigned"
    const UpdateVerificationStatus = await collection.updateOne(
      { "HCAComplitInformation.UserId": Userid },
      { $push: {  "HCAComplitInformation.Status":Try  } }
    );

    if (UpdateVerificationStatus.matchedCount === 0) {
      return { success: false, message: 'User not found!' };
    }

    return { success: true, message: 'Verification Status updated Successfully.' };
  } catch (err: any) {
    return { success: false, message: err.message || 'Internal Error' };
  }
};
export const DeleteHCAStatusInFullInformation = async (Userid: string) => {
  try {
    const Cluster = await clientPromise;
    const Db = Cluster.db("CurateInformation");
    const collection = Db.collection("CompliteRegistrationInformation");

    const UpdateResult = await collection.updateOne(
      { "HCAComplitInformation.UserId": Userid },
      { 
        $unset: { "HCAComplitInformation.Status": "" } 
      }
    );

    if (UpdateResult.matchedCount === 0) {
      return { success: false, message: "User not found!" };
    }

    return { success: true, message: "Status key deleted Successfully." };
  } catch (err: any) {
    return { success: false, message: err.message || "Internal Error" };
  }
};

export const HCASalaryUpdate = async (
  Userid: string,
  Amount: any,
  ApprovedBy: any,
  EffectiveDate: any,
  ImpReason:any
): Promise<{ success: boolean; message: string }> => {
  try {
    if (!Userid || Number(Amount) < 0) {
      return { success: false, message: "Invalid salary data." };
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection("CompliteRegistrationInformation");

    // Get existing HCA
    const existingUser: any = await collection.findOne(
      { "HCAComplitInformation.UserId": Userid },
      {
        projection: {
          "HCAComplitInformation.PaymentforStaff": 1,
          "HCAComplitInformation.SalaryHistory": 1,
        },
      }
    );

    if (!existingUser) {
      return { success: false, message: "User not found." };
    }

    const hca = existingUser.HCAComplitInformation;

    const salaryHistory = hca.SalaryHistory || [];
    const currentSalary = Number(hca.PaymentforStaff || 0);
    const newSalary = Number(Amount);

    const updateOps: any = {
      $set: {
        "HCAComplitInformation.PaymentforStaff": newSalary,
        "HCAComplitInformation.ApprovedBy": ApprovedBy,
      },
      $push: {
        "HCAComplitInformation.SalaryHistory": {
          Salary: newSalary,
          EffectiveFrom: EffectiveDate,
          ApprovedBy:ApprovedBy,
          Reason:ImpReason
        },
      },
    };

    // First salary update? Preserve the previous salary.
    if (salaryHistory.length === 0) {
      updateOps.$push["HCAComplitInformation.SalaryHistory"] = {
        $each: [
          {
            Salary: currentSalary,
            EffectiveFrom: hca.JoiningDate || "2021-01-01",
          },
          {
            Salary: newSalary,
            EffectiveFrom: EffectiveDate,
            ApprovedBy:ApprovedBy,
            Reason:ImpReason
          },
        ],
      };
    }

    const result = await collection.updateOne(
      { "HCAComplitInformation.UserId": Userid },
      updateOps
    );

    if (result.modifiedCount === 0) {
      return {
        success: true,
        message: "Salary already up to date.",
      };
    }

    return {
      success: true,
      message: "Salary updated Successfully.",
    };
  } catch (error: any) {
    console.error("HCASalaryUpdate Error:", error);

    return {
      success: false,
      message: error.message || "Internal server error",
    };
  }
};
export const UpdateFinelVerification=async(inputUserId:any)=>{
try{
      const Clustor = await clientPromise
    const Db = Clustor.db("CurateInformation")
    const Collection = Db.collection("Registration")
 
    const result = await Collection.updateOne(
      { userId: inputUserId },
      {
        $set: {
       FinelVerification:true
        },
      }
    );
        if (result.modifiedCount === 0) {
      return { success: false, message: 'User not found or no changes made.' };
    }

    return { success: true, message: 'Verification status updated successfully.' };
  } catch (err: any) {
    console.error("UpdateFinelVerification Error:", err);
    return {
      success: false,
      message: err?.message || "Internal server error",
    };
  }
};


export const UpdateRemainderTimer = async (UserId: any, NewTime: string, NewDate: any) => {
  try {
    const Clustor = await clientPromise
    const Db = Clustor.db("CurateInformation")
    const Collection = Db.collection("Registration")
    const UpdateTime = await Collection.updateOne(
      { userId: UserId },
      {
        $set: {
          RemainderTime: NewTime,
          RemainderDate: NewDate
        },
      }
    )
    if (UpdateTime.modifiedCount === 0) {
      return { success: false, message: 'User not found or no changes made.' };
    }

    return { success: true, message: 'Password updated Successfully.' };
  } catch (err: any) {

  }

}


export const GetDashboardStats = async (loggedInEmail:any) => {
  try {
   
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const Registration = db.collection("Registration");
    const Deployment = db.collection("Deployment");
    const Invoices = db.collection("Invoices");
    const Timesheet = db.collection("Timesheet");
    const Notifications = db.collection("Notifications");
    

    const now = new Date();

    const currentUTCYear = now.getUTCFullYear();
    const currentUTCMonth = now.getUTCMonth();

    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const [users, deployments, invoices, timesheets,NotificationCount] = await Promise.all([
      Registration.find(
        {},
        { projection: { userType: 1, LeadDate: 1, createdAt: 1 } }
      ).toArray(),

      Deployment.find(
        {},
        { projection: { StartDate: 1, ClientId: 1 } }
      ).toArray(),

      Invoices.find(
        {},
        { projection: { DeployDate: 1, status: 1 } }
      ).toArray(),

      Timesheet.find(
        {},
        { projection: { StartDate: 1, PDRStatus: 1 } }
      ).toArray(),
      
   Notifications.find(
        {},
        { projection: {Type:1, Status: 1, Date: 1 } }
      ).toArray(),
    ]);

    let monthReg = 0;
    let patientCount = 0;
    let healthcareUserCount = 0;
    let vendor = 0;

    const VALID_USER_TYPES = new Set(["healthcare-assistant"]);

    const getISODate = (value: any) => {
      if (!value) return null;
      if (value instanceof Date) return value;
      if (typeof value === "string") return new Date(value);
      if (value?.toDate) return value.toDate();
      return null;
    };

    for (const u of users) {
      const leadDate = getISODate(u.LeadDate);
      const createdDate = getISODate(u.createdAt);

      const isCurrentMonth =
        (leadDate &&
          leadDate.getUTCFullYear() === currentUTCYear &&
          leadDate.getUTCMonth() === currentUTCMonth)
          
        //   ||
        // (createdDate &&
        //   createdDate.getUTCFullYear() === currentUTCYear &&
        //   createdDate.getUTCMonth() === currentUTCMonth);

      if (!isCurrentMonth) continue;

      monthReg++;

      if (u.userType === "patient" || u.userType === "CallEnquiry") {
        patientCount++;
      } else if (VALID_USER_TYPES.has(u.userType)) {
        healthcareUserCount++;
      } else {
        vendor++;
      }
    }

   const allowedEmails = [
  "shreeshmacurate@gmail.com",
  "srinivasnew0803@gmail.com",
  "srivanikasham@curatehealth.in@gmail.com",
];

const NotificationCountFilter = NotificationCount.filter(
  (item: any) =>
    item.Status?.trim() === "Pending" &&
    (
      item.Type === "LEAVE_REQUEST" ||
      item.Type === "New Referral Request" ||
      (item.Type === "HCP Salary Request" &&
        loggedInEmail === "kirancuratehealth@gmail.com") ||
      (item.Type === "New Call Enquiry" &&
        item.NotifyEmploys?.includes(loggedInEmail)) ||
      item.Type === "EXPENSE_REQUEST" ||
      (
        (item.Type === "Refund Request" || item.Type === "New Call Enquiry" ||

          item.Type === "Attendance Edit Request") &&
        [
          "shreeshmacurate@gmail.com",
          "srinivasnew0803@gmail.com",
          "srivanikasham@curatehealth.in@gmail.com",
        ].includes(loggedInEmail?.trim())
      )
    )
).length;

    const deployedUnique = deployments.filter((i: any) => {
      if (!i?.StartDate || !i?.ClientId) return false;

      const [, month, year] = i.StartDate.split("/").map(Number);

      return month === currentMonth && year === currentYear;
    });

    const invoiceFiltered = invoices.filter((i: any) => {
      if (!i?.DeployDate) return false;

      const [, month, year] = i.DeployDate.split("/").map(Number);

      return month === currentMonth && year === currentYear && i.status !== "Draft";
    });

    const PDRcurrentMonth = now.getMonth();
    const PDRcurrentYear = now.getFullYear();

    const pendingPdr = timesheets.filter((t: any) => {
      if (!t.StartDate || t.PDRStatus !== false) return false;

      const [day, month, year] = t.StartDate.split("/").map(Number);

      const date = new Date(year, month - 1, day);

      if (isNaN(date.getTime())) return false;

      return (
        date.getMonth() === PDRcurrentMonth &&
        date.getFullYear() === PDRcurrentYear
      );
    }).length;

    return {
      success: true,
      data: {
        registeredUsers: patientCount,
        hcpListCount: healthcareUserCount,
        vendorsCount: vendor,
        hostelAttendanceCount: 0,
        registrationCount: monthReg,
        invoiceCount: invoiceFiltered.length,
        deployedLength: deployedUnique.length,
        timesheetcount: deployedUnique.length,
        pendingPdrCount: pendingPdr,
        documentComplianceCount: 0,
        Notifications:NotificationCountFilter,
        AccountsCout:deployedUnique.length,
        Employs: 0,
      },
    };
  } catch (error) {
    console.error("Dashboard Error:", error);

    return {
      success: false,
      data: {},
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


export const PostReferal=async(Info:any)=>{
  try {
const Cluster = await clientPromise
    const Db = Cluster.db("CurateInformation")
    const Collection = Db.collection("Referal")
    const result = await Collection.insertOne(Info)
       return {
      success: true,
      message: "Referral submitted successfully ✅",
      insertedId: result.insertedId.toString(),
    };

  }catch(Err:any){

  }
}

let dashboardCache: Record<
  string,
  {
    data: any;
    timestamp: number;
  }
> = {};

export const GetDashboardData = async (userId: string) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "UserId is required",
        data: null,
      };
    }

    const now = Date.now();
    const cacheKey = userId;

    if (
      dashboardCache[cacheKey] &&
      now - dashboardCache[cacheKey].timestamp < 30 * 60 * 1000
    ) {
     
      return dashboardCache[cacheKey].data;
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const Users = db.collection("Registration");
    const UsersFullInfo = db.collection("CompliteRegistrationInformation");
    const Deployment = db.collection("Deployment");

    const [profileRaw, registeredUsersRaw, fullInfoRaw, deployedLength] =
      await Promise.all([
        Users.findOne(
          { userId },
          {
            projection: {
              _id: 0,
              userId: 1,
              FirstName: 1,
              Email: 1,
            },
          }
        ),

        Users.find({}).toArray(),

        UsersFullInfo.find(
          {},
          {
            projection: {
              _id: 0,
            },
          }
        ).toArray(),

        Deployment.find(
          {},
          {
            projection: { _id: 0 },
          }
        ).toArray(),
      ]);

    const profile =
      profileRaw &&
      Object.fromEntries(
        Object.entries(profileRaw).map(([key, value]) => [
          key,
          safeDecrypt(value),
        ])
      );

    const safeUsers = registeredUsersRaw.map((user: any) => {
      const decryptedUser: any = {
        ...user,
        _id: user._id?.toString() ?? null,
      };

      for (const [key, value] of Object.entries(user)) {
        if (
          value &&
          typeof value === "object" &&
          "iv" in value &&
          "content" in value
        ) {
          try {
            decryptedUser[key] = decrypt(
              value as { iv: string; content: string }
            );
          } catch (e) {
            console.warn(
              `Failed to decrypt field ${key} for user ${user._id}:`,
              e
            );
            decryptedUser[key] = value;
          }
        }
      }

      return decryptedUser;
    });

    const fullInfo = fullInfoRaw.map((user: any) => {
      const info = user.HCAComplitInformation || {};

      return {
        ...user,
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
    });

    const response = {
      success: true,
      data: {
        profile: profile || null,
        registeredUsers: safeUsers || [],
        fullInfo: fullInfo || [],
        deployedLength: deployedLength || 0,
      },
    };

    dashboardCache[cacheKey] = {
      data: response,
      timestamp: now,
    };

    return response;
  } catch (error) {
    console.error("Dashboard Fetch Error:", error);

    return {
      success: false,
      message: "Failed to fetch dashboard data",
      data: null,
    };
  }
};




// export const GetAllUsersData = async () => {
//   try {
//     const cluster = await clientPromise;
//     const db = cluster.db("CurateInformation");

//     const registrationCollection = db.collection("Registration");
//     const fullInfoCollection = db.collection("CompliteRegistrationInformation");
//     const deploymentCollection = db.collection("Deployment");
//     const replacementCollection = db.collection("Replacement");
//     const terminationCollection = db.collection("Termination");

//     const safeDecrypt = (fieldValue: any) => {
//       try {
//         if (!fieldValue) return undefined;

//         if (
//           typeof fieldValue === "object" &&
//           fieldValue.iv &&
//           fieldValue.content
//         ) {
//           return decrypt(fieldValue);
//         }

//         return fieldValue;
//       } catch {
//         return fieldValue;
//       }
//     };

//     const [
//       registrationResult,
//       fullInfoResult,
//       deploymentResult,
//       replacementResult,
//       terminationResult,
//     ] = await Promise.all([
//       registrationCollection.find().toArray(),
//       fullInfoCollection.find().toArray(),
//       deploymentCollection.find().toArray(),
//       replacementCollection.find().toArray(),
//       terminationCollection.find().toArray(),
//     ]);

//     const registeredUsers = registrationResult.map((user: any) => {
//       const decryptedUser: any = {
//         ...user,
//         _id: user._id?.toString() ?? null,
//       };

//       for (const [key, value] of Object.entries(user)) {
//         if (
//           value &&
//           typeof value === "object" &&
//           "iv" in value &&
//           "content" in value
//         ) {
//           try {
//             decryptedUser[key] = decrypt(
//               value as { iv: string; content: string }
//             );
//           } catch {
//             decryptedUser[key] = value;
//           }
//         }
//       }

//       return decryptedUser;
//     });

//     const usersFullInfo = fullInfoResult.map((user: any) => {
//       const info: any = user.HCAComplitInformation || {};

//       return {
//         ...user,
//         _id: user._id.toString(),
//         HCAComplitInformation: {
//           ...info,
//           HCPFirstName: safeDecrypt(info["First Name"]),
//           HCPContactNumber: safeDecrypt(info["Mobile Number"]),
//           HCPEmail: safeDecrypt(info["EmailId"]),
//           HCPSurName: safeDecrypt(info["Surname"]),
//           HCPAdharNumber: safeDecrypt(info["Aadhar Card No"]),
//           "Phone No 1": safeDecrypt(info["Phone No 1"]),
//           "Phone No 2": safeDecrypt(info["Phone No 2"]),
//           "Email Id": safeDecrypt(info["Email Id"]),
//           "Client Aadhar No": safeDecrypt(info["Client Aadhar No"]),
//           "Patient Aadhar Number": safeDecrypt(info["Patient Aadhar Number"]),
//           "Alternative Client Contact": safeDecrypt(
//             info["Alternative Client Contact"]
//           ),
//         },
//       };
//     });

//     const mapIds = (data: any[]) =>
//       data.map((item) => ({
//         ...item,
//         _id: item._id.toString(),
//       }));

//     return {
//       RegisterdUsers: registeredUsers,
//       usersResult: usersFullInfo,
//       placementInfo: mapIds(deploymentResult),
//       replacementInfo: mapIds(replacementResult),
//       terminationInfo: mapIds(terminationResult),
//     };
//   } catch (err) {
//     console.error("Error fetching all data:", err);
//     return {
//       RegisterdUsers: [],
//       usersResult: [],
//       placementInfo: [],
//       replacementInfo: [],
//       terminationInfo: [],
//     };
//   }
// };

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


let applicationCache: any = null;
let applicationCacheTime = 0;

export const GetApplicationData = async () => {
  const now = Date.now();

  if (
    applicationCache &&
    now - applicationCacheTime < 30 * 60 * 1000
  ) {

    return applicationCache;
  }

  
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
  }).finally(() => console.timeEnd("GetDeploymentInfo"));

 
  const registeredPromise =
    GetRegidterdUsersforTimeSheet().finally(() =>
      console.timeEnd("GetRegidterdUsersforTimeSheet")
    );


  const usersPromise =
    GetUsersFullInfoforTimeSheet().finally(() =>
      console.timeEnd("GetUsersFullInfoforTimeSheet")
    );

  const [
    deploymentInfo,
    registeredUsers,
    usersFullInfo,
  ] = await Promise.all([
    deploymentPromise,
    registeredPromise,
    usersPromise,
  ]);

  applicationCache = {
    deploymentInfo,
    registeredUsers,
    usersFullInfo,
  };

  applicationCacheTime = now;

  return applicationCache;
};