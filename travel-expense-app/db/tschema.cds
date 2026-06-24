// db/schema.cds
namespace com.travel;

using { cuid, managed } from '@sap/cds/common';

// --------------------------------------------'
// 출장비 신청 entity
// --------------------------------------------
entity TravelRequests : cuid, managed {

    title : String(100) @mandatory;
    description : String(500);
    destination : String(100) @mandatory;
    departureDate : Date @mandatory;
    returnDate : Date @mandatory;
    amount : Decimal(10, 2) @mandatory;
    currency : String(3) default 'KRW';
    status : String(20) default 'Draft'; // Draft, Submitted, Approved, Rejected
    requester : String(100);

    //travelRequestId: String(36) not null;
    //employeeId: String(36) not null;
    //employeeName: String(100) not null;
    //department: String(100);
    //travelStartDate: Date not null;
    //travelEndDate: Date not null;
    //destination: String(200) not null;
    //purpose: String(500);
    //status: String(20) not null default 'Pending';
    //totalAmount: Decimal(10, 2);
}