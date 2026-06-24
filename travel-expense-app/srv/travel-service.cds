// srv/travel-service.cds

using com.travel from '../db/tschema';

service TravelService @(path: '/travel'){

    entity TravelRequests as projection on travel.TravelRequests;
 
    // 상태를 submitted로 변경하는 액션 정의
    //action submitTravelRequest(ID: String) returns String;
    action  submit(ID :UUID) returns { message: String; status: String; };
}
