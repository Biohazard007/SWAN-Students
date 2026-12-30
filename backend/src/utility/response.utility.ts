import { GenericResponse } from "./dto/generic.response";
import { Injectable, HttpCode } from "@nestjs/common";

@Injectable()
export class ResponseUtility {


    @HttpCode(204)
    public getSuccess(message:string, data : any) {
        var res = new GenericResponse();
        res.data = data;
        res.message = message;
        return res;
    }


    @HttpCode(204)
    public getSuccessMessage(message:string) {
        var res = new GenericResponse();
        res.message = message;
        return res;
    }


    @HttpCode(204)
    public getSuccessData( data : any) {
        var res = new GenericResponse();
        res.data = data;
        return res;
    }




    @HttpCode(404)
    public getFailed(message:string, data : any) {
        var res = new GenericResponse();
        res.data = data;
        res.message = message;
        return res;
    }


    @HttpCode(404)
    public getFailedMessage(message:string) {
        var res = new GenericResponse();
        res.message = message;
        return res;
    }


    @HttpCode(404)
    public getFailedData( data : any) {
        var res = new GenericResponse();
        res.data = data;
        return res;
    }
}