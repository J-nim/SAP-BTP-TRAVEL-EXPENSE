// db/schema.cds
namespace com.travel;

using { cuid, managed } from '@sap/cds/common';

// Enum 타입 정의
type TravelStatus : String(20) enum {
    Draft      = 'Draft';
    Submitted  = 'Submitted';
    Approved   = 'Approved';
    Rejected   = 'Rejected';
    Cancelled  = 'Cancelled';
}

type ExpenseCategory : String(30) enum {
    Transportation  = 'Transportation'; // 교통비
    Accommodation   = 'Accommodation';  // 숙박비
    Meals           = 'Meals';          // 식비
    Conference      = 'Conference';     // 회의비
    Other           = 'Other';          // 기타
}

// 부서마스터 (독립 엔티티)
entity Departments : cuid {
    name          : String(100) @mandatory;
    code          : String(10)  @mandatory;
    manager       : String(100);
}

// 출장비 신청(메인 엔티티)
entity TravelRequests : cuid, managed {
    title         : String(100)    @mandatory;
    description   : String(500);
    destination   : String(100)    @mandatory;
    departureDate : Date           @mandatory;
    returnDate    : Date           @mandatory;
    totalAmount   : Decimal(10, 2) @readonly; //  총 금액은 하위 엔티티에서 계산되어 자동으로 설정됨
    currency      : String(3)    default 'KRW';
    status        : TravelStatus default 'Draft';
    requester     : String(100);
    requesterEmail: String(100);
    department_ID : String(100);    
    purpose       : LargeString;

    // ASSOCIATION : 부서는 독립적으로 존재
    departments     : Association to Departments;

    // Composition : 비용항목은 신청없이 존재 불가.
    items          : Composition of many ExpenseItems on items.request = $self;

    // composition : 승인 이력도 신청에 종속
    approvalLogs   : Composition of many ApprovalLogs on approvalLogs.request = $self;
}


// 비용항목 (TravelRequest에 종속)
entity ExpenseItems : cuid {
    request       : Association to TravelRequests;
    category      : ExpenseCategory @mandatory;
    itemTitle     : String(200)     @mandatory;
    amount        : Decimal(15, 2)  @mandatory;
    receiptUrl    : String(500); // 영수증 파일 경로
    expenseDate   : Date            @mandatory;
    note          : String(300);
}   

// 승인 이력 (TravelRequest에 종속)
entity ApprovalLogs : cuid, managed {
    request       : Association to TravelRequests;
    action        : String(20);     
    comment       : String(500);
    actor         : String(100);
}