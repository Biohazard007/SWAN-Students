import { Admin } from "../admins/entities/admin.entity";
import { PhotoDto } from "../photos/dto/photo.dto";
import { Photo } from "../photos/entities/photo.entity";

import { ReportCardDto } from "../report-cards/dto/report-card.dto";
import { ReportCard } from "../report-cards/entities/report-card.entity";
import { SponsorDto } from "../sponsor/dto/sponsor.dto";
import { Sponsor } from "../sponsor/entities/sponsor.entity";
import { StudentDetail } from "../students/dto/student-detail.dto";
import { Student } from "../students/entities/student.entity";

export class DtoConverter {


    /** Never includes the password hash. */
    public static getOwnDetailDto(user: Admin) {
        const { id, name, username, email, phone, role, isActive, lastSignIn, createdDate } = user;
        return { id: +id, name: name.trim(), username, email, phone, role, isActive, lastSignIn, createdDate };
    }

    public static getReportCardDto(reportCard: ReportCard): ReportCardDto {
        var reportCardDto = new ReportCardDto();
        reportCardDto.id = reportCard.id;
        // reportCardDto.isDeleted = reportCard.isDeleted;
        reportCardDto.fileName = reportCard.fileName;
        reportCardDto.year = reportCard.year;
        reportCardDto.semester = reportCard.semester;
        reportCardDto.uploadDate = reportCard.uploadDate;
        reportCardDto.studentId = reportCard.student.id;
        reportCardDto.filePath = 'report-cards/image/';
        return reportCardDto;
    }

    /** Leaves out caste and health details: the list never needs them. */
    public static getStudentListItem(student: Student, files: { reportCards: number; photos: number; agreements: number }) {
        const { id, name, sex, birthDate, birthDateBs, school, grade, majorSubject, permanentAddress, temporaryAddress, motherName, fatherName, recommendedBy,
            sponsorFullName, sponsorStartDate, sponsorEndDate, sponsorWhatsapp, sponsorEmail, sponsorAmount } = student;
        return { id: +id, name, sex, birthDate, birthDateBs, school, grade, majorSubject, permanentAddress, temporaryAddress, motherName, fatherName, recommendedBy,
            sponsorFullName, sponsorStartDate, sponsorEndDate, sponsorWhatsapp, sponsorEmail, sponsorAmount,
            profilePic: student.profilePicture, hasBirthCertificate: !!student.birthCertificate, files };
    }

    public static getStudentDetail(student: Student, viewer: Admin, reportCards?: ReportCard[], photos?: Photo[], sponsors?: Sponsor[]) {
        var studentDetail = new StudentDetail();
        studentDetail.id = +student.id;
        studentDetail.isDeleted = student.isDeleted;
        studentDetail.restricted = viewer.role === 'viewer';
        studentDetail.name = student.name;
        studentDetail.sex = student.sex;
        studentDetail.caste = studentDetail.restricted ? null : student.caste;
        studentDetail.permanentAddress = student.permanentAddress;
        studentDetail.temporaryAddress = student.temporaryAddress;
        studentDetail.school = student.school;
        studentDetail.grade = student.grade;
        studentDetail.majorSubject = student.majorSubject;
        studentDetail.fatherName = student.fatherName;
        studentDetail.motherName = student.motherName;
        studentDetail.fatherProfession = student.fatherProfession;
        studentDetail.motherProfession = student.motherProfession;
        studentDetail.noOfSiblings = student.noOfSiblings;
        studentDetail.ownHomeOrLand = student.ownHomeOrLand;
        studentDetail.familyExpenditure = student.familyExpenditure;
        studentDetail.recommendedBy = student.recommendedBy;
        studentDetail.sponsorFullName = student.sponsorFullName;
        studentDetail.sponsorStartDate = student.sponsorStartDate;
        studentDetail.sponsorEndDate = student.sponsorEndDate;
        studentDetail.sponsorWhatsapp = student.sponsorWhatsapp;
        studentDetail.sponsorEmail = student.sponsorEmail;
        studentDetail.sponsorAmount = student.sponsorAmount;
        studentDetail.birthDate = student.birthDate;
        studentDetail.birthDateBs = student.birthDateBs;
        studentDetail.disability = studentDetail.restricted ? null : student.disability;
        studentDetail.reportCards = [];
        studentDetail.gallery = [];
        studentDetail.sponsors = [];
        studentDetail.profilePic = student.profilePicture;
        studentDetail.profilPicPath = 'students/profile-pic/';
        studentDetail.birthCertificate = student.birthCertificate;
        studentDetail.birthCertificatePath = 'students/birth-certificate/';

        if (reportCards) {
            reportCards.forEach(reportCard => {
                studentDetail.reportCards.push(this.getReportCardDto(reportCard))
            })
        }

        if(photos) {
            photos.forEach(photo => {
                studentDetail.gallery.push(this.getPhotoDto(photo))
            })
        }

        if(sponsors) {
            sponsors.forEach(sponsor => {
                studentDetail.sponsors.push(this.getSponsorDto(sponsor))
            })
        }
        return studentDetail;


    }


    public static getPhotoDto(photo: Photo){
        var photoDto = new PhotoDto();

        photoDto.caption = photo.caption;
        photoDto.id =photo.id;
        photoDto.fileName = photo.fileName;
        photoDto.filePath = 'photos/image/';

        photoDto.uploadedDate = photo.uploadDate;
        photoDto.studentId = photo.student.id;

        return photoDto;
    }

    
    public static getSponsorDto(sponsor: Sponsor){
        var sponsorDto = new SponsorDto();

        sponsorDto.caption = sponsor.caption;
        sponsorDto.id =sponsor.id;
        sponsorDto.fileName = sponsor.fileName;
        sponsorDto.filePath = 'sponsor/image/';

        sponsorDto.uploadedDate = sponsor.uploadDate;
        sponsorDto.studentId = sponsor.student.id;

        return sponsorDto;
    }
}
