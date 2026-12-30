import { PhotoDto } from "../../photos/dto/photo.dto";
import { ReportCardDto } from "../../report-cards/dto/report-card.dto";
import { SponsorDto } from "../../sponsor/dto/sponsor.dto";

export class StudentDetail {

    id: number;
    isDeleted: boolean;
    /** True when this account may not see caste and health details. */
    restricted: boolean;

    name: string;
    sex: string;
    birthDate: string;
    birthDateBs: string;
    caste: string;
    permanentAddress: string;
    temporaryAddress: string;
    school: string;
    grade: string; //validation?
    majorSubject: string; //check optional?
    disability: string;

    fatherName: string;
    motherName: string;
    fatherProfession: string;
    motherProfession: string;
    noOfSiblings: number;
    ownHomeOrLand: string;
    familyExpenditure: number;



    recommendedBy: string;
    sponsorFullName: string;
    sponsorStartDate: string;
    sponsorEndDate: string;
    sponsorWhatsapp: string;
    sponsorEmail: string;
    sponsorAmount: number;

    reportCards: ReportCardDto[];
    gallery: PhotoDto[];
    sponsors: SponsorDto[];

    profilePic: string;
    profilPicPath: string;

    birthCertificate: string;
    birthCertificatePath: string;
}