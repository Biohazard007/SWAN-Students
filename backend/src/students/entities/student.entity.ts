import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity()
export class Student {

    @PrimaryGeneratedColumn({ type: "bigint" })
    id: number;

    @Column()
    name: string;

    @Column()
    sex: string;
    @Column({ type: "date", nullable: true })
    birthDate: string;
    @Column({nullable: true})
    birthDateBs: string; // date
    @Column()
    caste: string;
    @Column()
    permanentAddress: string;
    @Column()
    temporaryAddress: string;
    @Column()
    school: string;
    @Column()
    grade: string; //validation?
    @Column()
    majorSubject: string; //check optional?
    @Column()
    disability: string;


    @Column()
    fatherName: string;
    @Column()
    motherName: string;
    @Column()
    fatherProfession: string;
    @Column()
    motherProfession: string;
    @Column()
    noOfSiblings: number;
    @Column()
    ownHomeOrLand: string;
    @Column({ type: "double" })
    familyExpenditure: number;



    @Column()
    recommendedBy: string;

    @Column()
    sponsorFullName: string;
    @Column({ type: "date", nullable: true })
    sponsorStartDate: string;
    @Column({ type: "date", nullable: true })
    sponsorEndDate: string;
    @Column()
    sponsorWhatsapp: string;
    @Column()
    sponsorEmail: string;
    @Column({ type: "double" })
    sponsorAmount: number;



    @Column({ type: 'boolean' })
    isDeleted: boolean;

    @Column({ nullable: true })
    profilePicture: string;

    @Column({ nullable: true })
    birthCertificate: string;

}
