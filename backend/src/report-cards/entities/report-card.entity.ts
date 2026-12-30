import { Student } from "../../students/entities/student.entity";
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";

@Entity()
export class ReportCard {

    @PrimaryGeneratedColumn({ type: "bigint" })
    id: number;

    @Column()
    year: string;

    @Column({ nullable: true })
    semester: string;

    @Column()
    fileName: string;

    @Column()
    isDeleted: boolean;

    @ManyToOne(()=> Student, {cascade: true, eager: true}) 
    @JoinColumn()
    student: Student;

    @Column()
    uploadDate: Date;
}
