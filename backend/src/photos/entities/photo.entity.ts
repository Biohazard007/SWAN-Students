import { Student } from "../../students/entities/student.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class Photo {


    @PrimaryGeneratedColumn({ type: "bigint" })
    id: number;

    @Column()
    fileName: string;

    @Column()
    isDeleted: boolean;

    @Column()
    caption: string;

    @ManyToOne(()=> Student, {cascade: true, eager: true}) 
    @JoinColumn()
    student: Student;


    @Column()
    uploadDate: Date;

    
}
