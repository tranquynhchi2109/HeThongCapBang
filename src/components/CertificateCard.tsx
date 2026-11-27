import React from 'react';
import type {CertificateData} from '../types';
import {isPrivate} from '../service/privateCertificate';
export default function CertificateCard({cert,size='medium'}:{cert:CertificateData;size?:'small'|'medium'|'large'}){
 return <div className={'certificate-preview '+(size==='large'?'large':'')}><div className="flex justify-between items-center text-xs gap-2"><span>QNU • CHỨNG CHỈ</span><span>#{cert.tokenId}</span></div><h3>CHỨNG CHỈ</h3><p>TRƯỜNG ĐẠI HỌC QUY NHƠN</p>{isPrivate(cert)?<><strong>Hồ sơ riêng tư</strong><span>Yêu cầu khóa để đọc nội dung</span></>:<><span>Chứng nhận</span><strong>{cert.studentName}</strong><span>{cert.courseName}</span><span>Xếp loại: {cert.grade}</span></>}<small>Ngày cấp: {new Date(Number(cert.issueDate)*1000).toLocaleDateString('vi-VN')}</small><span className={cert.status==='revoked'?'notice':'positive'}>{cert.status==='revoked'?'Đã thu hồi':'Đã cấp'}</span></div>;
}
