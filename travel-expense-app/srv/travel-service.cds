// srv/travel-service.cds

//using com.travel from '../db/tschema';
using com.travel from '../db/schema';


service TravelService @(path: '/travel'){

    //entity TravelRequests as projection on travel.TravelRequests;
    // 상태를 submitted로 변경하는 액션 정의
    //action submitTravelRequest(ID: String) returns String;
    //action  submit(ID :UUID) returns { message: String; status: String; };



    // 메인 엔티티풀
    entity TravelRequests as projection on travel.TravelRequests actions {
        //  제출(Draft->Submitted) 액션 정의
        action submit() returns TravelRequests;

        // 승인(Submitted->Approved) 액션 정의
        action approve(comment: String) returns TravelRequests;

        // 반려(Submitted->Rejected) 액션 정의
        action reject(comment: String) returns TravelRequests;
      
        };

    entity ExpenseItems  as projection on travel.ExpenseItems;
    entity Departments   as projection on travel.Departments;

    // 승인이력은 직접 수정 불가(읽기전용)
    @readonly
    entity ApprovalLogs as projection on travel.ApprovalLogs;

    // Custom Function (읽기전용)
    function getStatusSummary() returns array of {
       status : String; count  : Integer;  totalAmount :Decimal;
    };

}



