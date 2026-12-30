export class ReportCardDto {

    id: number;
    year: string;
    semester: string;
    fileName: string;
    isDeleted: boolean;
    studentId: number;
    uploadDate: Date;

    filePath: string;
}