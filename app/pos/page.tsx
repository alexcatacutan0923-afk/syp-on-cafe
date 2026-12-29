"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "./pos.css";
import { chooseReceiptQuote, getSeasonalReceiptTheme } from "@/lib/receipt-quotes";
import { supabase } from "@/lib/supabase";
import { addCloudStamp, claimCloudFreeDrink, CloudMember, listCloudMembers, searchCloudMembers } from "@/lib/member-cloud";

type Category = "All" | "Coffee" | "Matcha" | "Soda" | "Milky" | "Fries" | "Signature" | "Waffle" | "ADDS";
type Payment = "Cash" | "GCash" | "Maya";
type ReceiptStyle = "eco" | "classic" | "premium";
type DiscountReason = "None" | "Loyalty Reward" | "Promo" | "Senior/PWD" | "Manager Adjustment" | "Other";
type ShiftStats = { sales: number; orders: number; members: number; freeDrinks: number; loading: boolean; error: string };

type LiveOrderItem = { name: string; size: string; qty: number; unitPrice: number; image: string; details: string };
type LiveOrderSnapshot = {
  mode: "cart" | "thank-you";
  queueNo?: string;
  receiptNo?: string;
  items: LiveOrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  customerName?: string;
  memberCode?: string;
  memberStamps?: number;
  paymentMethod?: Payment;
  cashReceived?: number;
  changeDue?: number;
  amountDue?: number;
  orderType?: "WALK-IN" | "DELIVERY";
  deliveryAddress?: string;
  deliveryLandmark?: string;
  deliveryFee?: number;
  stampAdded?: boolean;
  rewardClaimed?: boolean;
  updatedAt: string;
};
type KitchenOrder = LiveOrderSnapshot & {
  id: string;
  queueNo: string;
  receiptNo: string;
  status: "new" | "preparing" | "ready" | "served";
  createdAt: string;
  note?: string;
};

type OnlineOrderRow = {
  id: number;
  order_number: string;
  customer_name: string;
  mobile: string;
  order_type: "pickup" | "delivery";
  payment_method: "cash" | "gcash";
  payment_status?: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  notes?: string | null;
  created_at: string;
};

type OnlineOrderItemRow = {
  product_name: string;
  size?: string | null;
  price: number;
  quantity: number;
  line_total?: number | null;
  temperature?: string | null;
};

function playOnlineOrderTone() {
  try {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, context.currentTime);
    oscillator.frequency.setValueAtTime(1180, context.currentTime + 0.16);
    gain.gain.setValueAtTime(0.16, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.48);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.48);
    oscillator.addEventListener("ended", () => void context.close());
  } catch (error) {
    console.error("Unable to play online order alert:", error);
  }
}

function printOnlineOrderReceipt(order: OnlineOrderRow, items: OnlineOrderItemRow[], cashierName: string) {
  const popup = window.open("", "_blank", "width=420,height=900");
  if (!popup) return false;

  const rows = items.map((item) => `<tr><td>${item.quantity}× ${escapeReceiptText(item.product_name)}<small>${escapeReceiptText([item.temperature, item.size].filter(Boolean).join(" · "))}</small></td><td>₱${Number(item.line_total ?? item.price * item.quantity).toLocaleString("en-PH")}</td></tr>`).join("");
  const preparationCopy = order.order_type === "delivery" ? "RIDER COPY" : "STORE / PREPARATION COPY";

  const receiptCopy = (copyLabel: string, footer: string) => `<main class="r">
    <div class="c"><div class="brand">SYP ON CAFÉ</div><div class="copy">${copyLabel}</div><div class="muted">ONLINE ORDER RECEIPT</div></div>
    <div class="dash"></div>
    <div class="line"><span>Order</span><b>${escapeReceiptText(order.order_number)}</b></div>
    <div class="line"><span>Date</span><b>${new Date(order.created_at).toLocaleString("en-PH")}</b></div>
    <div class="line"><span>Cashier</span><b>${escapeReceiptText(cashierName || "Alex")}</b></div>
    <div class="line"><span>Customer</span><b>${escapeReceiptText(order.customer_name)}</b></div>
    <div class="line"><span>Mobile</span><b>${escapeReceiptText(order.mobile)}</b></div>
    <div class="tag">${order.order_type.toUpperCase()} · ${order.payment_method.toUpperCase()}${order.payment_status ? ` · ${escapeReceiptText(order.payment_status.toUpperCase())}` : ""}</div>
    <div class="dash"></div><table>${rows}</table><div class="dash"></div>
    <div class="line"><span>Subtotal</span><b>₱${Number(order.subtotal || 0).toLocaleString("en-PH")}</b></div>
    <div class="line"><span>Delivery</span><b>₱${Number(order.delivery_fee || 0).toLocaleString("en-PH")}</b></div>
    <div class="line total"><span>TOTAL</span><b>₱${Number(order.total || 0).toLocaleString("en-PH")}</b></div>
    ${order.notes ? `<div class="dash"></div><div class="notes"><b>Notes:</b><br>${escapeReceiptText(order.notes).replaceAll("\n", "<br>")}</div>` : ""}
    <div class="dash"></div><div class="c muted">${footer}</div>
  </main>`;

  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeReceiptText(order.order_number)}</title><style>
    @page{size:80mm auto;margin:3mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#111;margin:0}.r{width:72mm;margin:0 auto;padding:1mm 0}.c{text-align:center}.brand{font-size:20px;font-weight:900}.copy{display:inline-block;margin:5px 0 2px;padding:4px 9px;border:2px solid #111;font-size:13px;font-weight:900;letter-spacing:.08em}.muted{font-size:11px;color:#555}.dash{border-top:1px dashed #333;margin:8px 0}table{width:100%;border-collapse:collapse;font-size:12px}td{padding:4px 0;vertical-align:top}td:last-child{text-align:right;font-weight:700}small{display:block;color:#555;margin-top:2px}.line{display:flex;justify-content:space-between;gap:8px;font-size:12px;margin:4px 0}.line b{text-align:right}.total{font-size:18px;font-weight:900}.tag{border:1px solid #111;padding:6px;text-align:center;font-weight:800;margin:8px 0}.notes{font-size:11px}.cut{width:72mm;margin:8mm auto;border-top:2px dashed #111;text-align:center;position:relative}.cut span{position:relative;top:-9px;background:#fff;padding:0 6px;font-size:10px;font-weight:800}@media print{.copy-break{break-before:page;page-break-before:always}.cut{display:none}}
  </style></head><body>
    ${receiptCopy("CUSTOMER COPY", "Keep this receipt for order claiming.<br>Thank you, KaSYP!")}
    <div class="cut"><span>✂ CUT HERE</span></div>
    <div class="copy-break">${receiptCopy(preparationCopy, order.order_type === "delivery" ? "For rider handoff and delivery verification.<br>Please verify payment before release." : "For barista preparation and counter release.<br>Please verify payment before preparing.")}</div>
    <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),700)}<\/script>
  </body></html>`);
  popup.document.close();
  return true;
}

const LIVE_ORDER_KEY = "syp-live-order-v1";
const KITCHEN_ORDERS_KEY = "syp-kitchen-orders-v1";
const DISPLAY_CHANNEL = "syp-cafe-live-v1";
const LAST_POS_RECEIPT_KEY = "syp-last-pos-receipt-html-v1";
const LAST_POS_STICKER_KEY = "syp-last-pos-sticker-html-v1";
const POS_STICKER_SIZE_KEY = "syp-pos-sticker-size-v1";
const STICKER_QR_DATA_URL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAWgAAAFoAQAAAABSnlx4AAACMUlEQVR42u2ay44bQQwDWUH+/5eZgx4zzi2ADGwA7sVrD081AkWpG+sf/n4p6qijjjrqn6H+LUnU/xaSRX3ieuB9GoJHvOWijkx9MbKQmR/qnYTgDe8q7KZsyVvV8j4NwXO1QQIhLK/RhOB1fWvLHMk0aEvCIXjPu6BWp+xKN5Kw92kInvFe36A7JM384x2E4BHvl2UUYtwe/tfTEDzzbyYFSu6sso7usfEQvFEjZE8hQzE3WMZOHvxGPqEt2wJ1CEdd3yF4qMbY5RjuWl8zr7onBG/URXlCSC9NJp7UNmVaaAhe8d69CR7ajbzHn+mkIXhU30O061jUHgV9JsIQvJovoXtltc3PIIjjJ6d+Mu4hzLOLfT5C8FTtids8zdN6UxfZf5/nb2utg7Fw2sQz71zm7z3bwb02eTdLG1Lf1/l7NoMb/5izndT3N/LgTj17QDxp3JVdQvDOT1wL2C5kS7YRuE8cUt+X/XL7Y5d1x5Ke7U3mnev8/bE02U2KmDspIXi7P3mWVZMHX7/vlB+CR/3ySduunLK3Tmi7Ce9jNTJzGj+1PUF8V1cheJNPqItVplYpTOfkuWcVgpf5ZFPKdMo2FnZXmPx9x/uZIecMkzlde65FhOCd2p7Tec/ie61FmXfu1b2P2iTSMRG5Hjn98gvqgTzBe/DvawjBE/9+0vj0Se3x/E71IXiofux7judryqQuJzv3T+7n+VmToI+B532zMASv5vkwiTrqqKP+v9R/AAsuL+loHpLlAAAAAElFTkSuQmCC";
const PERMANENT_CUP_STICKER_DATA_URL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZAAAAFAAQAAAAC6+hdOAAAACXBIWXMAAB84AAAfOAGTPyf1AAAV6UlEQVR42u2bf4xc11XHP/e+l5nndOuZ/GjZVJOd8dai/AHqZUHfnpQkkf1SofyBEpUK3CNEg8cc2hOJUTuY5tuoFhcQirQjIrZeqqgJFxUAFLiT4rWOICyl2SSuSEtK3tlVvS9q+XW+SN5s37/DHfff9mN205U+E5x/Pzrwz9557zvmec77nWgn/25fmqshVkasiV0Wuivx/E1lXN/7e7HX37FK94kN/4weukkQ8Ufs03uFJvxRRwsJutbZY5iY5++IOIhHAOoCsf+4GVDCVPHdc8ld6xydl2ytrPSwiwVBEwy+9zuv5Do+VP/jsozus8sv7gZtDqwvhuPKlw8TGDgO87v3A8kIuMquPtauPBD9Wk5D7ARoPAelP9NDAZnTx0ub5yjMfuLYmkr0KbNzrAclmnJvSu5VQZH/x0BdqIuMUuG7DAc47+9HwQJa1T8W+yp62zyivbjsPmHnxDwN455kfB1mX6Ug6U4l0DhYH2q2db7JPRI4fbwxF5ptvEySm3fsNd+osnesKw9RNMkpE5Nz8WwYin/LeKS6g9T/6XgizdieX3lrzGPnWDCQv/HYbZueugCT0G7hTDzLTtD8bOLVV0qaIXOio4yKr5x4RTVPCpZtwHHlhy/5sJ6up7yTAdX36MDMNyGgd3aVD89i6iLwqIpKe2e5jow9xTiS54SlB1tcbs4P2NE7ngyKyLiKS7RNpySvyqogMRQ7GA5H0NnVZJKYpGrrZ86u/tTZLpAEPQN3OeJN/Gb90XyAhHL0SAeFDQPPwNEjcvv0AMNvcNxCRZJDbQrUCFhgkA5G9q+dEsluOvk3k8t+IaPiZBz4DftaMzgCctSebAGwkIHf+dw9U2AdYAo33+L5IBVNs6AxgFGDiIQV4axuIZvcDDv8MzwEaN8Obv2P/r/KCcdElCezpLgA+WZAA6D3LNvY1GRe+6P0CvQ6VZQBYzN30PLA2PAxv/WVApBku7WkfWLrQcUQkgd1DEYkWnGedUCJE0ueuHBERZ7EjcvkZEY3gw+JR/1NkgEowIBaFj3kAAXrumgDEC2OY2gRNNn0DM3ckP6MuaoBmvq+VMHgZVBzChjsNLHrXwzV3mtgfJz/7BD/JuNQZ2ioAghkP1INOBOqzC2sBbgwugBO8WcdNjDM2jaRrfsItDiFyPXAMwI7j27qXlOJQNomuewK5vsDVpXSxxGRnLvY5nRsddgPE42n49MbWleLInZ8+WIjcSJvgmne919jbYC+w2t0Yt9ZKpP7FVwmtyK2nSNQUPaNLkBYPTQVAsUqUK4lLem127cZwTR0dexkQuu8EuMGVS2fKJYFu+5LdWOLSi/C1WdZduT8DmEoY+ygWwyLnvGJzlqRPeXi7oyW6IxFJIR0aMMM5tBqkgyKUv+mY9xon7dN4/Q005FpA03ZzJIb3z1BqJlYvDdk/yHMvv+6jBlZUFVoe2/S9wi6XghujXGQLP3vue6MMXs4TRXFI9+6u4n9obSwjuSEJ/N8OLqdKRCRKyQHPuw0VUqhy6SPKpEaXVw6NzwY4T6y+SwN0pbq3XvnHlCoysgdhTw31s8qoqj5m08rtMF1uLf6HRuEwhwFR2VusCjYzZQHaVWVYq7utyAgH1TkcfGzsAuNepYhIpi6Vbt32l8qNfSf4Bk/wJ2RAesFE2jp/6npeElFY/wqFjzU68csZXmvr4u8DifQumm205kKVVjNmuN+usvXxzYy1ZL09Nh9dyuNMzp4lDMvSxZWH7Cr4ROriIT4wUWhlo4GaUalj/77+585VKqVeN/inW7+1fADw4tL46DaFBN+W4lwaqrG7w9S8NnVHq1xHTWkZlz9wogFsgYZWtpX+ePKlmdkMcA0A5+c6hVvZ6lzPJAYRFy/ot5dIlYhkeXzE0ZR3pHkxpIyXDzUHIr8ngiTdaB7arUNpS0SklT9Ax7sDJ2IixG4R0QAvGNT5NsBJs4mRQc3pOb9eNPUBSWFpicWloKNEJFH5xlTaPEIt/784HEj6JRHEWHjBMyIxQyviNFFVkaebA0kfEUHSWzdm3/zUmZbISERijDIp8xMi6Xv0UEaPiGjS8Nbs9ifSseoZ65v08lK46i65xq3D9VUgDV3g44DE6obosnvbEkaXwOws7rcGoveIiMggDociybHGUJKWObGb/W5auMmBPAbPy4ory/akQkicCOiDRoUh+G9FeBRwb7OyCUgeLOsAOnhjwNlPA5IsAPyUd/DYf4qIDBIREYlo4Bw8tJIORQarH+uKbMwfkASGonHbztKu9ovg7AUImqXhfu2AlD62OQ9J01nGRcNca21qohtoA1mnZvlP/yetvz8naFRwYPZH3TRXoXD2wVIzzBVHAuBbvwnIfIhmFKzPX0jXfBNB6ZKBi13hIj27atvrAe/ToD/xKJqEGPD7BgyToh5R6TIwZ7MA56fnoPllHyRZXImAuZXjIiIxrjGlCI5IKCJyKpkZiAT7miJffrwpmkShbzriMJ//fA5EleLHd/eEoMZnQS4mIPFKEp1aeWqJrohIkgdV1JWgKUloIiwbiMgfi8g3j4toduHi923qcWfylLqG75H0iowGW3bxido2HURNo9OH4sH3omggkp2TeCAiT4nIleN5IFfL6KiTK3OsFX6l1zkP2UmK5qaxUyu6bIA7b0fSTWBq3feBHwOcHTZWtBWBIxISI5I+EpXR2d2+seL1bgAnJoCPtxvV7nK7iEHh0TxgSjI9Hac/TFudAPTCoB+i2u3x9xEZ1f7q9nkPjE+2wuC1RZLKd6M2Hing0Q9/qH5/am2TBks+Kmbqh6IInJjx+JqjgPTQUQ2Ya68r9k3ckpD9xi4tkVOVZyZWKZuwPpCwpMAJ1tX3Ub+sPv3DLIY0GoA/QTLUN5bYvnUsKkz7zDsiWbeamPKNbRY/4K7mdbxmSMq+LIMs3oHu2F35s10CWgCpAExvExnPlXk7WA/yxqfXO8kZE4aNmUmR9HTZHi2Y7E+yDN6dJISUC/OAFXnVsBtrIdCx2LLam24ext8HTlFvrQb2xK68RURE/nkgIhKazBdD5mTE+waSdbPOwFTOyp7YumE3vAWAfcX5ZWOlvDOQxepSJSUaXQwg/ZvxrdB6QErwBz6VvH++EDnYOwHAG8wn+6SoMU/dnXcGgV9llUSS3APebEycRkMRiVW4yAwdRLKugeYMtZLrkqfH8zZhdUKA+T7T38VxQJ1gYNBy3m5Mf+cowNs/5JtQ1ACtMOYthoKROQsHRZeUvTgHyO6tAEjWUVHRYLUCFRQBETfLE4ufBpi7xWZJGxxfor1AWPTz0XQhoh79CIAzn2fegoxKWDsGOP28XCi6JBl/9tdFJHuPCZiQA10RkaCVMMNUJVIQWSmsfx5gdtQDmMvTWJC4KGuMJUBU1ZO/DZAka4B7xNSjwpZmIXBWA0A+CmS6DOT0kXAoIu+4eFFEskGyODBtnKyIPISInEoRkaSZbwyR9Jl4KCLt1SsiIqckGRqq4MDgnKQMRboJQ5G4VYpkvysiIgejXTnVlTv/HE1J3YFIN2YgEndL9ZXxyl9r7jc5VE1G7TIpEPcqHxlSoDN1N/BKLzd2M44sUuQ45ldE7jRvr4kB70Lu+57Jlnt8QOlopWyXNZCv6O4FkAodmaL9oIpRhUi7QoMVDpMk7v6QEoyjlddKFk2LMGns7Dfvxl4r6xEX7MG2/GLRNIt6XrHEAUgegBDxdxDJE5ZHD1P24SQsmbos5sKZHUQcI+PqbphvUXoefsM46/J4p+riSfPPERExFGPaShHRTZHWk6bonXwZyB4lSC83Reg4XApAcCDcIb2a/i05Oppf7ZQGegHIaEC0U0Y2Gqx7UdkqWsEpJ4p3ENnOvvvrygePs+3pqc4PNRrI4hhgPPCJ+zrZJrLeey3J9El6vKu9fRUvvqlwv6Lba5u22veje9QOGyvLNWVrnXYr9AG+EYTxTj4WGfW9+Rm7RafHSgApMQcrbrlSFmTXG48OVdg0G5OIB4AmCToqdXnWL0HKiPriFyc2doEkSaVaW362iJ889JPTFyLbhoepBwdojLdcVW5syx5TVvZ+0lvIy6Bk3ZcMhechVkS+UoDBWuFY2WrH5Ja35w1HwLVk5SpFIPdmtzmcC/S8lAWm5YBnRRbLh6qVJy8tFzACbfos5VQnqnHBVlcq2+4rLWGdDI+FLm27SjgssDCvvFtpD2guVLbYaAI9K/JMN7KhbzLj1KITej6uPT5PCSqhjW9F7hlOhEu+lh7nYNxs+AEwpQIrct9yv6BOjClCUkv9RUUTgPNCiTCcq+NM3JWkeUgkMT2LiESDSnoFDt9i+anCpGbstOVbXG1HdUz+pC1gUi+zLu0CfOK8zcgFKOQO8/5hXmwlI1tbvf6Qd9J620cBL6mV1mnSyWdvMVPDPFfuG3xP5MJA8vIrdWq6jH92b0FTbOYwTroyDW/0ravpcV2Xr1lo8ELjZM2oMPrYSwhB2agwIm70lDXzPpsUgwTP+GBqDBss19Qvota9LVwDGPfMbyjg6LoBzbWdE5+O5tLcYfzyex0BvVHtxN5emP1U+mR+Yot7cnqpuZp1RSShZQsSERE12fDGEH2wLpJSVuOAjTCpUK4W3JyklfWKtrbQpcCIJ/z8E5XxJpNYxnl+GUc7qq+et1XPbnh+cpS684mtFXBOO69UnHCX9gEubxORGjGygLc3N9aJLRUAOk4mO77UBpKICa1iehkPRUSyplQPWewULd4+3UtbUbcqUtnYKKpTsCUv0F4zjNE2XZoTafKlQi9vlAd5OCHi+hPZ/KjN+67xtyCYVD+bGLletuPbh9Oe6ewaakL9ySntubiVD9DTOcMzGYJVg7ivkel3Gztk/Rz32oX6G5asS4OaRMhIqTboKO/1PINTGtazPEJfDesVAG3YBBXn4dYwtJGGz6s8IX38zoniZQrnuzDub5pCNp9yItKVy3m916qpfzydg2mRdBDXvkCyoSU5NgY1kW4yx3xjKFkrrn2hyQLysqXhb4uDf/o6qKNxXUkZFQaZsEuYLBLODSTrviL1jY1EsmEhEpdz+ri/yIxreJi6yBU5l4uIiCQlg54Ro04PJW3F2xiSk2pH46sw5gN/GUyUm2u4uPXyoMLu9tt8fuuhsoItQCleubf6wQK5L4xcD/U7B0D12vV7IXI5YFCyTImkuTaBkpD+B0XSrjxU6vKMCeSoSsOlGUAmh07R188/Bpyo2uTnAndbNZ0IwKu8w8Vr3b2taN67PVlgxjxq7Qi4r3zn80XxkAP084GG4ZF6CdsHSC7eqgO99Rf/XoMa4HNMRmRG+PRtAF+aeRw1bLwfnBRg5BlAdfON3edhz5aDGkAfXgAGz+21Fd5aDr89NG32x+mWLfwsGMp1ATB7sijMLxv2aA00KXBLCzHFmvfRHMRmIZTWKwkQrivfUr9Mm42J2mQ5h/Ulo512gY07/qoNBHFp+T+x8bLhCq/ko5pWNhCRSyIH3xZ2+i0RGcQM5FwzSlsDmRbReQoMPvl4ASw2OMd3HPrG0Yl+63M5Jo8BvZZTwwu2Zg686YUPG2j52BoEbYC9oNE+W6TBT9yfPxgsFUR4xOJCkTh6MX17Gypi08vpUGBYibGx1woK1jRCn4dp0HAXj12jeNOTRYNXBNxm1VXSSvP+vvFRqV7l2mfV3/hKXIIt+8jsxph2o61fYKroFJyiG/n5gkf2oG+ZOw3NIzAoK7RK92dZ0fjOBhytsgr7GT1ov9+q1DHN/zLvgnZ/O2vddMm+VjLvhfrGu/3dKqwM5TWIhj1w3g4eCqVq97BKrlnDhgTNf8UN7edni8nxHeFr3IV7JlvmEmKq8KQttsx9wJuuVQLX5FHowtP7Toz2ZPiGuNvYsOaWZo1359o8v2o4wY3oAs1ytqcdwkTp0C42Jj673TF6dx3Do0kVllYdPxfJAjwnhj+z381P9oCWvsnsKuN1dRstW+/tikzPnr19Eq8Wdx8oTizmwr0Fd8hMQwWANy4GZdsPeeuyVC5caPV43iBPKE+YlHbx+HDzUQvmLjfnRjiTcqYq8tWtorNw8QjXoGuBKjCgdN+t/GMtI3RLpBdDCdq7kO6y+bVFvfpHVesvrZcbyxbh3fbCAejvmbh98A29smquAqAGjnDvfGlcdY+5ZxCuqYMHqtP9ilumxoHjoGZKiXZl/GpF5Ox0KeLCKK3giFHgP3794R4/UnWxyiGHB2m60A4AXrZzkHDlrrhsxIF2RRd/iVoJYRzFHffr7FlU6V+00CjuSjRtc9443UrqrESnnNGoB4OtrDixo0W/FE4wuOWJpcndD/vlia3njKgeGm5ox9hPq3PwhPb3GxTmtztu1jP3OfDewIDSRgF9oyDbeWPONGE6LtsQKRwrrP9Pj9VyY00Zl5+oqGgYebgWmBVM1j5bzSGSKzFTm0RW+Op7dhfxoiK+On7AWlCXDLL0VLwOMD5v8KNs3u/izlQgNTe7LNWbgc9uAmB8sjpKQsP7Rv1RUraHTlhJCR2ArbBGT2mY9sLmfrLVIvEZDPcBNRsCmwHAV7uVE/tGflmq3javBDY/mLtLyWqNgXedbQYTHlgmuzWC05eqI2/7k+nTqNN1pFvP8vkup15dm0ziYw2ny0/yGPd11iYJFuEzvfNlGBmRTfEbFdcwRS9z6MjcBLn+vuVtWUyiDDjkm3sXY7NeM0EFs8xB3PapDjo1PM1jqbJJNQ17uZ7NFJkyt6+CGhWg4QQd5i3wV5K4k8R95qiPqossxmmcmaCci5lpavPeEEDGPtTyfhbgIcSP5bWcp4oa4d0A3GXy/6NvzEfzmrGhSxoKuITnuxr+e7HiOj966FlzxyjfuAZBHzlGNAV8hmbgHINzVbPu+W5Fm5dBs7XRA7gB4FHT9HBXNYXNOJVr5BdMrowVH+TTXwexHe+basa7/rsVMDdZLOGLDgJkv5J/caxWMI2fLeHiDaCJzXT4/ntA2YonquYiGteXWH3AYDIEHiqE9M/t0a9U9XfaeQ1T6IKPOgx3gdyYP7T3I1VlnAo2uUZkDt4LbUietYe0a3E7tm4A41Eb5HJI91ROoxXEx/HWJOdzTuKRDBK/KbqMeZwijJ65vMO0owU0vziFhrbNE1MPWTbzr7dObhdZBXD+1hQkNj+81MgP6u86O5LrgP4CmnYztgR49rm8Jr29QpNNtOcPm17MculvvmyeyO7Luxlk25joC+YiaJGn35HLXruWl8jZ3ERtuTxAk6Ey26V8Iv/RM9Yv9dmJuVQMGqe8QxG9Pl+l18nfqKMT+7rHOFhBiHs2ltpFQ1KpfNt5VtTosKjy5x2zMV3MFqonFgPqRXBREV+dK6LUvH5fqsRDnc5Cw2NFY2DxUB0sE0Bc71vMLOmm0Yn6eBPuL57bKv9jx80Nk4RcmPbsNhrbK+PRzE4FSVPqZVV9fPvNyXqkzl1sz2U0cnqXm5RSyt/h1s32l6Wl4uJh9weNHnvlcOgHXm16zZe6+v9er4pcFbkq8n9c5H8ATfAokwc77uYAAAAASUVORK5CYII=";


async function printReceiptDirectQz(receiptHtml: string, jobName: string) {
  const w = window as any;
  if (!w.qz) {
    await new Promise<void>((resolve, reject) => {
      const existing = document.getElementById("qz-tray-script") as HTMLScriptElement | null;
      if (existing) {
        if (w.qz) { resolve(); return; }
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => reject(new Error("Hindi ma-load ang QZ Tray library.")), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.id = "qz-tray-script";
      script.src = "https://cdn.jsdelivr.net/npm/qz-tray@2.2.5/qz-tray.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Hindi ma-load ang QZ Tray library."));
      document.head.appendChild(script);
    });
  }
  if (!w.qz) throw new Error("QZ Tray library is unavailable.");
  w.qz.security.setCertificatePromise((resolve: (value: string) => void, reject: (reason: any) => void) => {
    fetch("/api/qz/certificate", { cache: "no-store" }).then(async response => {
      const value = await response.text();
      if (response.ok) resolve(value); else reject(value);
    }).catch(reject);
  });
  w.qz.security.setSignatureAlgorithm("SHA512");
  w.qz.security.setSignaturePromise((toSign: string) => (resolve: (value: string) => void, reject: (reason: any) => void) => {
    fetch("/api/qz/sign", {
      method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request: toSign }),
    }).then(async response => {
      const value = await response.text();
      if (response.ok) resolve(value); else reject(value);
    }).catch(reject);
  });
  if (!w.qz.websocket.isActive()) await w.qz.websocket.connect();
  const printers = await w.qz.printers.find();
  const receiptPrinter = (Array.isArray(printers) ? printers : [printers])
    .find((name: string) => String(name).trim() === "EPSON TM-T88IV Receipt");
  if (!receiptPrinter) throw new Error("Hindi makita ang EPSON TM-T88IV Receipt sa QZ Tray.");

  // Render the actual receipt first, then size the QZ page to its content height.
  const printableHtml = receiptHtml.replace(/<script[\s\S]*?<\/script>/gi, "");
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;left:-10000px;top:0;width:302px;height:1px;border:0;visibility:hidden";
  document.body.appendChild(frame);
  let markup = "";
  let receiptHeight = 0;
  try {
    const doc = frame.contentDocument;
    if (!doc) throw new Error("Hindi ma-render ang receipt.");
    doc.open();
    doc.write(printableHtml);
    doc.close();
    await new Promise<void>((resolve, reject) => {
      if (doc.readyState === "complete") { resolve(); return; }
      frame.onload = () => resolve();
      frame.onerror = () => reject(new Error("Hindi ma-load ang receipt preview."));
    });
    const images = Array.from(doc.images);
    await Promise.all(images.map(img => img.complete ? Promise.resolve() : new Promise<void>(resolve => {
      img.onload = () => resolve(); img.onerror = () => resolve(); window.setTimeout(resolve, 4000);
    })));
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const receipt = doc.querySelector(".receipt") as HTMLElement | null;
    if (!receipt) throw new Error("Hindi makita ang receipt content.");
    const heightPx = Math.max(receipt.scrollHeight, receipt.getBoundingClientRect().height);
    receiptHeight = Math.max(45, Math.ceil(heightPx * 25.4 / 96) + 4);
    const styles = Array.from(doc.querySelectorAll("style")).map(style => style.textContent || "").join("\n")
      .replace(/@page\s*\{[^}]*\}/i, "@page{size:80mm " + receiptHeight + "mm;margin:0}");
    markup = '<!doctype html><html><head><meta charset="utf-8"><style>' +
      styles +
      'html,body{display:block!important;width:80mm!important;min-width:80mm!important;max-width:80mm!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;overflow:visible!important;background:#fff!important;color:#000!important}body{width:80mm!important}</style></head><body>' +
      receipt.outerHTML + '</body></html>';
  } finally {
    frame.remove();
  }
  const config = w.qz.configs.create(receiptPrinter, {
    units: "mm", size: { width: 80, height: receiptHeight }, margins: 0,
    scaleContent: false, jobName,
  });
  await w.qz.print(config, [{ type: "pixel", format: "html", flavor: "plain", data: markup }]);
}


async function printStickerDirectQz(stickerHtml: string, jobName: string, stickerWidth = 70, stickerHeight = 50) {
  const w = window as any;
  if (!w.qz) {
    await new Promise<void>((resolve, reject) => {
      const existing = document.getElementById("qz-tray-script") as HTMLScriptElement | null;
      if (existing) {
        if (w.qz) { resolve(); return; }
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => reject(new Error("Hindi ma-load ang QZ Tray library.")), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.id = "qz-tray-script";
      script.src = "https://cdn.jsdelivr.net/npm/qz-tray@2.2.5/qz-tray.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Hindi ma-load ang QZ Tray library."));
      document.head.appendChild(script);
    });
  }
  if (!w.qz) throw new Error("QZ Tray library is unavailable.");
  w.qz.security.setCertificatePromise((resolve: (value: string) => void, reject: (reason: any) => void) => {
    fetch("/api/qz/certificate", { cache: "no-store" }).then(async response => {
      const value = await response.text();
      if (response.ok) resolve(value); else reject(value);
    }).catch(reject);
  });
  w.qz.security.setSignatureAlgorithm("SHA512");
  w.qz.security.setSignaturePromise((toSign: string) => (resolve: (value: string) => void, reject: (reason: any) => void) => {
    fetch("/api/qz/sign", {
      method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request: toSign }),
    }).then(async response => {
      const value = await response.text();
      if (response.ok) resolve(value); else reject(value);
    }).catch(reject);
  });
  if (!w.qz.websocket.isActive()) await w.qz.websocket.connect();
  const printers = await w.qz.printers.find();
  const stickerPrinter = (Array.isArray(printers) ? printers : [printers])
    .find((name: string) => String(name).trim() === "TP870 S");
  if (!stickerPrinter) throw new Error("Hindi makita ang TP870 S (Grozziie) sa QZ Tray.");

  const parsed = new DOMParser().parseFromString(stickerHtml, "text/html");
  const css = Array.from(parsed.querySelectorAll("style")).map(style => style.textContent || "").join("\n");
  // Keep both supported templates for the separate manual print action.
  // Checkout auto-print uses buildStickerHtml and contains only regular drink stickers.
  const stickerPages = Array.from(parsed.body.querySelectorAll(":scope > article.sticker, :scope > article.camera-sticker"));
  if (!stickerPages.length) throw new Error("Walang nakitang sticker pages na ipi-print.");
  for (let index = 0; index < stickerPages.length; index += 1) {
    const page = stickerPages[index].cloneNode(true) as HTMLElement;
    const image = page.querySelector("img");
    if (image) image.setAttribute("src", new URL(image.getAttribute("src") || "", window.location.origin).href);
    const pageHtml = '<!doctype html><html><head><meta charset="utf-8"><style>' + css +
      '\n@page{size:' + stickerWidth + 'mm ' + stickerHeight + 'mm;margin:0}html,body{display:block!important;width:' + stickerWidth + 'mm!important;height:' + stickerHeight + 'mm!important;min-width:' + stickerWidth + 'mm!important;min-height:' + stickerHeight + 'mm!important;max-width:' + stickerWidth + 'mm!important;max-height:' + stickerHeight + 'mm!important;margin:0!important;padding:0!important;overflow:hidden!important;background:#fff!important}body{position:relative!important}.sticker,.camera-sticker{width:' + stickerWidth + 'mm!important;height:' + stickerHeight + 'mm!important;margin:0!important;box-shadow:none!important;page-break-after:auto!important;break-after:auto!important}.camera-sticker-quote{font-size:12px!important;line-height:1.15!important;padding:2px!important}\n</style></head><body>' +
      page.outerHTML + '</body></html>';
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;left:-10000px;top:0;width:302px;height:190px;border:0;visibility:hidden";
    document.body.appendChild(frame);
    try {
      const doc = frame.contentDocument;
      if (!doc) throw new Error("Hindi ma-render ang sticker page " + (index + 1) + ".");
      doc.open();
      doc.write(pageHtml);
      doc.close();
      await new Promise<void>(resolve => {
        if (doc.readyState === "complete") { resolve(); return; }
        frame.onload = () => resolve();
        frame.onerror = () => resolve();
      });
      await Promise.all(Array.from(doc.images).map(img => img.complete ? Promise.resolve() : new Promise<void>(resolve => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        window.setTimeout(resolve, 8000);
      })));
      if (Array.from(doc.images).some(img => !img.complete || img.naturalWidth === 0)) {
        throw new Error("Hindi ma-load ang camera sticker image. Subukan ulit ang print.");
      }
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const config = w.qz.configs.create(stickerPrinter, {
        units: "mm", size: { width: stickerWidth, height: stickerHeight }, orientation: stickerWidth >= stickerHeight ? "landscape" : "portrait",
        rotation: 0, margins: 0, scaleContent: false, jobName: jobName + " " + (index + 1) + "/" + stickerPages.length,
      });
      await w.qz.print(config, [{ type: "pixel", format: "html", flavor: "plain", data: pageHtml }]);
    } finally {
      frame.remove();
    }
  }
}
function buildPermanentCupStickerHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><title>SYP Permanent Cup Sticker</title>
  <style>
    @page{size:50mm 40mm;margin:0}
    *{box-sizing:border-box}
    html,body{margin:0;padding:0;width:50mm;height:40mm;overflow:hidden;background:#fff}
    .camera-sticker{width:50mm;height:40mm;margin:0;padding:0;overflow:hidden}
    .camera-sticker img{display:block;width:100%;height:100%;object-fit:fill}
  </style></head><body>
  <article class="camera-sticker"><img src="${PERMANENT_CUP_STICKER_DATA_URL}" alt="SYP ON CAFE permanent cup design"></article>
  </body></html>`;
}

function buildUploadedCupStickerHtml(imageDataUrl: string, width = 50, height = 70) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>SYP Cup Design</title><style>
    @page{size:${width}mm ${height}mm;margin:0}*{box-sizing:border-box}
    html,body{margin:0;padding:0;width:${width}mm;height:${height}mm;overflow:hidden;background:#fff}
    .camera-sticker{width:${width}mm;height:${height}mm;margin:0;padding:0;overflow:hidden;background:#fff}
    .camera-sticker img{display:block;width:100%;height:100%;object-fit:contain}
  </style></head><body><article class="camera-sticker"><img src="${imageDataUrl}" alt="Uploaded SYP cup sticker design"></article>
  <script>
    const image = document.querySelector('.camera-sticker img');
    let printStarted = false;
    const startPrint = () => {
      if (printStarted) return;
      printStarted = true;
      setTimeout(() => window.print(), 250);
    };
    window.addEventListener('afterprint', () => {
      if (window.opener) window.opener.postMessage({type:'SYP_SECOND_STICKER_PRINT_FINISHED'}, window.location.origin);
    }, {once:true});
    if (image && !image.complete) {
      image.addEventListener('load', startPrint, {once:true});
      image.addEventListener('error', startPrint, {once:true});
      setTimeout(startPrint, 2500);
    } else {
      window.onload = startPrint;
    }
  <\/script></body></html>`;
}

function buildCombinedCupStickerHtml(firstStickerHtml: string, secondImageDataUrl: string, firstWidth: number, firstHeight: number) {
  const parsed = new DOMParser().parseFromString(firstStickerHtml, "text/html");
  const css = Array.from(parsed.querySelectorAll("style")).map((style) => style.textContent || "").join("\n");
  const firstStickerPages = Array.from(parsed.body.querySelectorAll(":scope > article.sticker"));
  if (!firstStickerPages.length) throw new Error("Walang unang sticker na maisasama sa print preview.");
  const firstPagesHtml = firstStickerPages.map((page) => page.outerHTML).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SYP Combined Cup Stickers</title>
    <style>${css}
      @page landscape { size: ${firstWidth}mm ${firstHeight}mm; margin: 0; }
      @page portrait { size: 50mm 70mm; margin: 0; }
      html, body { margin: 0 !important; padding: 0 !important; width: auto !important; min-width: 0 !important; background: #fff !important; }
      body { display: block !important; }
      article.sticker { page: landscape; width: ${firstWidth}mm !important; height: ${firstHeight}mm !important; margin: 0 !important; break-after: page !important; page-break-after: always !important; box-shadow: none !important; }
      article.camera-sticker { page: portrait; width: 50mm !important; height: 70mm !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; break-after: auto !important; page-break-after: auto !important; }
      article.camera-sticker img { display: block !important; width: 100% !important; height: 100% !important; object-fit: contain !important; }
      @media screen { body { padding: 8px !important; background: #eee !important; } article.sticker, article.camera-sticker { margin: 0 auto 8px !important; background: #fff !important; box-shadow: 0 2px 10px #0002 !important; } }
      @media print { html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; } article.sticker, article.camera-sticker { margin: 0 !important; box-shadow: none !important; } }
    </style></head><body>${firstPagesHtml}
    <article class="camera-sticker"><img src="${secondImageDataUrl}" alt="Uploaded SYP cup sticker design"></article>
    <script>
      const image = document.querySelector('.camera-sticker img');
      let printStarted = false;
      const startPrint = () => {
        if (printStarted) return;
        printStarted = true;
        setTimeout(() => window.print(), 250);
      };
      window.addEventListener('afterprint', () => {
        if (window.opener) window.opener.postMessage({type:'SYP_STICKER_PRINT_FINISHED'}, window.location.origin);
      }, {once:true});
      if (image && !image.complete) {
        image.addEventListener('load', startPrint, {once:true});
        image.addEventListener('error', startPrint, {once:true});
        setTimeout(startPrint, 2500);
      } else {
        window.onload = startPrint;
      }
    <\/script></body></html>`;
}

function openReceiptWindow(receiptHtml: string, existingWindow?: Window | null) {
  const printWindow =
    existingWindow && !existingWindow.closed
      ? existingWindow
      : window.open("", "_blank", "width=420,height=780");

  if (!printWindow) return false;

  printWindow.document.open();
  printWindow.document.write(receiptHtml);
  printWindow.document.close();
  return true;
}

function publishCafeEvent(type: string, payload: unknown) {
  if (typeof window === "undefined") return;
  try {
    const channel = new BroadcastChannel(DISPLAY_CHANNEL);
    channel.postMessage({ type, payload });
    channel.close();
  } catch {
    // localStorage remains the cross-tab fallback.
  }
}

function makeQueueNumber(date: Date) {
  const shiftStart = new Date(date);
  if (date.getHours() < 4) shiftStart.setDate(shiftStart.getDate() - 1);
  shiftStart.setHours(17, 0, 0, 0);
  const key = `syp-queue-${shiftStart.toISOString().slice(0, 10)}`;
  const next = Math.max(1, Number(window.localStorage.getItem(key) || "0") + 1);
  window.localStorage.setItem(key, String(next));
  return `A-${String(next).padStart(3, "0")}`;
}


type Product = {
  id: string;
  name: string;
  size: string;
  price: number;
  category: Exclude<Category, "All">;
  image: string;
  bestseller?: boolean;
};

type AddOn = { id: string; name: string; price: number };
type Customization = {
  temperature: "Iced" | "Hot";
  sugar: "0%" | "25%" | "50%" | "75%" | "100%";
  ice: "No Ice" | "Less Ice" | "Normal Ice" | "Extra Ice";
  espressoShots: number;
  flavor?: string;
  addons: AddOn[];
  notes: string;
};
type CartItem = Product & {
  lineId: string;
  qty: number;
  unitPrice: number;
  customization: Customization;
};

const fallbackProducts: Product[] = [
  { id: "americano-16", name: "Americano", size: "16oz", price: 69, category: "Coffee", image: "/products/iced-americano-official.webp" },
  { id: "americano-22", name: "Americano", size: "22oz", price: 79, category: "Coffee", image: "/products/iced-americano-official.webp" },
  { id: "spanish-16", name: "Spanish Latte", size: "16oz", price: 89, category: "Coffee", image: "/products/spanish-latte.webp", bestseller: true },
  { id: "spanish-22", name: "Spanish Latte", size: "22oz", price: 109, category: "Coffee", image: "/products/spanish-latte.webp", bestseller: true },
  { id: "oreo-16", name: "Oreo Latte", size: "16oz", price: 79, category: "Coffee", image: "/products/oreo-latte-corrected.webp" },
  { id: "oreo-22", name: "Oreo Latte", size: "22oz", price: 99, category: "Coffee", image: "/products/oreo-latte-corrected.webp" },
  { id: "milo-latte-16", name: "Iced Milo Latte", size: "16oz", price: 79, category: "Coffee", image: "/products/iced-milo-latte.webp" },
  { id: "milo-latte-22", name: "Iced Milo Latte", size: "22oz", price: 99, category: "Coffee", image: "/products/iced-milo-latte.webp" },
  { id: "vanilla-16", name: "Vanilla Latte", size: "16oz", price: 89, category: "Coffee", image: "/products/roasted-almond-latte-corrected.webp" },
  { id: "vanilla-22", name: "Vanilla Latte", size: "22oz", price: 109, category: "Coffee", image: "/products/roasted-almond-latte-corrected.webp" },
  { id: "french-vanilla-16", name: "French Vanilla Latte", size: "16oz", price: 89, category: "Coffee", image: "/products/french-vanilla-latte.webp" },
  { id: "french-vanilla-22", name: "French Vanilla Latte", size: "22oz", price: 109, category: "Coffee", image: "/products/french-vanilla-latte.webp" },
  { id: "almond-16", name: "Roasted Almond Latte", size: "16oz", price: 99, category: "Coffee", image: "/products/roasted-almond-latte-corrected.webp" },
  { id: "almond-22", name: "Roasted Almond Latte", size: "22oz", price: 119, category: "Coffee", image: "/products/roasted-almond-latte-corrected.webp" },
  { id: "biscoff-16", name: "Biscoff Latte", size: "16oz", price: 99, category: "Coffee", image: "/products/biscoff-latte.webp" },
  { id: "biscoff-22", name: "Biscoff Latte", size: "22oz", price: 119, category: "Coffee", image: "/products/biscoff-latte.webp" },

  // Hot Coffee Collection — unified official black SYP cup
  { id: "hot-americano-8", name: "Hot Americano", size: "8oz", price: 49, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-americano-12", name: "Hot Americano", size: "12oz", price: 69, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-spanish-8", name: "Hot Spanish Latte", size: "8oz", price: 79, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-spanish-12", name: "Hot Spanish Latte", size: "12oz", price: 89, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-oreo-8", name: "Hot Oreo Latte", size: "8oz", price: 69, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-oreo-12", name: "Hot Oreo Latte", size: "12oz", price: 79, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-milo-8", name: "Hot Milo Latte", size: "8oz", price: 69, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-milo-12", name: "Hot Milo Latte", size: "12oz", price: 79, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-mocha-8", name: "Hot Mocha", size: "8oz", price: 79, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-mocha-12", name: "Hot Mocha", size: "12oz", price: 89, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-white-mocha-8", name: "Hot White Mocha", size: "8oz", price: 79, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-white-mocha-12", name: "Hot White Mocha", size: "12oz", price: 89, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-almond-8", name: "Hot Roasted Almond Latte", size: "8oz", price: 89, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-almond-12", name: "Hot Roasted Almond Latte", size: "12oz", price: 99, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-biscoff-8", name: "Hot Biscoff Latte", size: "8oz", price: 89, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-biscoff-12", name: "Hot Biscoff Latte", size: "12oz", price: 99, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-salted-caramel-8", name: "Hot Salted Caramel", size: "8oz", price: 89, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },
  { id: "hot-salted-caramel-12", name: "Hot Salted Caramel", size: "12oz", price: 99, category: "Coffee", image: "/products/hot-coffee-black-cup.webp" },

  { id: "milo-dino-16", name: "Milo Dino", size: "16oz", price: 79, category: "Milky", image: "/products/milo-dino.webp" },
  { id: "milo-dino-22", name: "Milo Dino", size: "22oz", price: 99, category: "Milky", image: "/products/milo-dino.webp" },
  { id: "oreo-milky-16", name: "Oreo Milky", size: "16oz", price: 79, category: "Milky", image: "/products/oreo-milky.webp" },
  { id: "oreo-milky-22", name: "Oreo Milky", size: "22oz", price: 99, category: "Milky", image: "/products/oreo-milky.webp" },
  { id: "caramel-macchiato-16", name: "Caramel Macchiato", size: "16oz", price: 99, category: "Milky", image: "/products/caramel-macchiato.webp", bestseller: true },
  { id: "caramel-macchiato-22", name: "Caramel Macchiato", size: "22oz", price: 119, category: "Milky", image: "/products/caramel-macchiato.webp", bestseller: true },
  { id: "white-choco-16", name: "Milky White Choco", size: "16oz", price: 99, category: "Milky", image: "/products/milky-white-choco.webp" },
  { id: "white-choco-22", name: "Milky White Choco", size: "22oz", price: 119, category: "Milky", image: "/products/milky-white-choco.webp" },
  { id: "milky-choco-16", name: "Milky Choco", size: "16oz", price: 99, category: "Milky", image: "/products/milky-choco.webp" },
  { id: "milky-choco-22", name: "Milky Choco", size: "22oz", price: 119, category: "Milky", image: "/products/milky-choco.webp" },
  { id: "matcha-16", name: "Matcha Latte", size: "16oz", price: 109, category: "Matcha", image: "/products/matcha-latte.webp", bestseller: true },
  { id: "matcha-22", name: "Matcha Latte", size: "22oz", price: 129, category: "Matcha", image: "/products/matcha-latte.webp", bestseller: true },
  { id: "strawberry-matcha-16", name: "Strawberry Matcha", size: "16oz", price: 109, category: "Matcha", image: "/products/strawberry-matcha.webp" },
  { id: "strawberry-matcha-22", name: "Strawberry Matcha", size: "22oz", price: 129, category: "Matcha", image: "/products/strawberry-matcha.webp" },
  { id: "mango-matcha-16", name: "Mango Matcha", size: "16oz", price: 109, category: "Matcha", image: "/products/mango-matcha.webp" },
  { id: "mango-matcha-22", name: "Mango Matcha", size: "22oz", price: 129, category: "Matcha", image: "/products/mango-matcha.webp" },
  { id: "blueberry-matcha-16", name: "Blueberry Matcha", size: "16oz", price: 109, category: "Matcha", image: "/products/blueberry-matcha.webp" },
  { id: "blueberry-matcha-22", name: "Blueberry Matcha", size: "22oz", price: 129, category: "Matcha", image: "/products/blueberry-matcha.webp" },
  { id: "biscoff-matcha-16", name: "Biscoff Matcha", size: "16oz", price: 119, category: "Matcha", image: "/products/biscoff-matcha.webp" },
  { id: "biscoff-matcha-22", name: "Biscoff Matcha", size: "22oz", price: 139, category: "Matcha", image: "/products/biscoff-matcha.webp" },
  { id: "oreo-matcha-16", name: "Oreo Matcha", size: "16oz", price: 119, category: "Matcha", image: "/products/oreo-matcha.webp" },
  { id: "oreo-matcha-22", name: "Oreo Matcha", size: "22oz", price: 139, category: "Matcha", image: "/products/oreo-matcha.webp" },

  { id: "green-apple-16", name: "Green Apple", size: "16oz", price: 39, category: "Soda", image: "/products/green-apple.webp" },
  { id: "green-apple-22", name: "Green Apple", size: "22oz", price: 49, category: "Soda", image: "/products/green-apple.webp" },
  { id: "mango-soda-16", name: "Mango", size: "16oz", price: 39, category: "Soda", image: "/products/mango.webp" },
  { id: "mango-soda-22", name: "Mango", size: "22oz", price: 49, category: "Soda", image: "/products/mango.webp" },
  { id: "orange-16", name: "Orange", size: "16oz", price: 39, category: "Soda", image: "/products/orange.webp" },
  { id: "orange-22", name: "Orange", size: "22oz", price: 49, category: "Soda", image: "/products/orange.webp" },
  { id: "strawberry-soda-16", name: "Strawberry", size: "16oz", price: 39, category: "Soda", image: "/products/strawberry.webp" },
  { id: "strawberry-soda-22", name: "Strawberry", size: "22oz", price: 49, category: "Soda", image: "/products/strawberry.webp" },
  { id: "watermelon-16", name: "Watermelon", size: "16oz", price: 39, category: "Soda", image: "/products/watermelon.webp" },
  { id: "watermelon-22", name: "Watermelon", size: "22oz", price: 49, category: "Soda", image: "/products/watermelon.webp" },
  { id: "blueberry-soda-16", name: "Blueberry", size: "16oz", price: 39, category: "Soda", image: "/products/blueberry.webp" },
  { id: "blueberry-soda-22", name: "Blueberry", size: "22oz", price: 49, category: "Soda", image: "/products/blueberry.webp" },
  { id: "peach-16", name: "Peach", size: "16oz", price: 39, category: "Soda", image: "/products/peach.webp" },
  { id: "peach-22", name: "Peach", size: "22oz", price: 49, category: "Soda", image: "/products/peach.webp" },

  { id: "choco-boom-16", name: "SYP Choco Boom", size: "16oz", price: 99, category: "Signature", image: "/products/syp-choco-boom.webp", bestseller: true },
  { id: "choco-boom-22", name: "SYP Choco Boom", size: "22oz", price: 119, category: "Signature", image: "/products/syp-choco-boom.webp", bestseller: true },
  { id: "white-rush-16", name: "SYP White Rush", size: "16oz", price: 99, category: "Signature", image: "/products/syp-white-rush.webp" },
  { id: "white-rush-22", name: "SYP White Rush", size: "22oz", price: 119, category: "Signature", image: "/products/syp-white-rush.webp" },

  { id: "fries-small", name: "SYP Bites", size: "Small", price: 49, category: "Fries", image: "/products/syp-fries.webp" },
  { id: "fries-medium", name: "SYP Cravings", size: "Medium", price: 79, category: "Fries", image: "/products/syp-fries.webp" },
  { id: "fries-barkada", name: "SYP Overload", size: "Barkada", price: 119, category: "Fries", image: "/products/syp-fries.webp" },
  { id: "waffle-syp", name: "Syp Waffle", size: "Regular", price: 69, category: "Waffle", image: "/products/syp-waffle.webp" },
  { id: "waffle-cheesy", name: "Syp Cheesy Waffle", size: "Regular", price: 79, category: "Waffle", image: "/products/syp-waffle.webp" },
  { id: "waffle-hotdog", name: "Syp Hotdog Waffle", size: "Regular", price: 79, category: "Waffle", image: "/products/syp-waffle.webp" },
  { id: "waffle-chocolate", name: "Syp Chocolate Waffle", size: "Regular", price: 89, category: "Waffle", image: "/products/syp-waffle.webp" },
];

const categories: Category[] = ["All", "Coffee", "Matcha", "Soda", "Milky", "Fries", "Waffle", "Signature", "ADDS"];
const money = (value: number) => `₱${Math.max(0, value).toLocaleString("en-PH")}`;

export default function PosPage() {
  const [category, setCategory] = useState<Category>("All");
  const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [payment, setPayment] = useState<Payment>("Cash");
  const [orderType, setOrderType] = useState<"WALK-IN" | "DELIVERY">("WALK-IN");
  const [deliveryMobile, setDeliveryMobile] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryLandmark, setDeliveryLandmark] = useState("");
  const [deliveryFee, setDeliveryFee] = useState(30);
  const [cash, setCash] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [discountReason, setDiscountReason] = useState<DiscountReason>("None");
  const [customDiscount, setCustomDiscount] = useState("");
  const [customerQuery, setCustomerQuery] = useState("");
  const [memberResults, setMemberResults] = useState<CloudMember[]>([]);
  const [selectedMember, setSelectedMember] = useState<CloudMember | null>(null);
  const [memberSearching, setMemberSearching] = useState(false);
  const [memberSearchError, setMemberSearchError] = useState("");
  const [addStamp, setAddStamp] = useState(true);
  const [redeemFreeDrink, setRedeemFreeDrink] = useState(false);
  const [autoPrint, setAutoPrint] = useState(true);
  const [stickerWidth, setStickerWidth] = useState(70);
  const [stickerHeight, setStickerHeight] = useState(50);
  const [stickerSizeLoaded, setStickerSizeLoaded] = useState(false);
  const [lastReceiptHtml, setLastReceiptHtml] = useState("");
  const [lastStickerHtml, setLastStickerHtml] = useState("");
  const [selectedPdfName, setSelectedPdfName] = useState("");
  const [selectedPdfUrl, setSelectedPdfUrl] = useState("");
  const [secondPrintImage, setSecondPrintImage] = useState("");
  const [secondPrintFileName, setSecondPrintFileName] = useState("");
  const secondPrintInputRef = useRef<HTMLInputElement>(null);
  const pdfFileInputRef = useRef<HTMLInputElement>(null);
  const selectedPdfUrlRef = useRef<string | null>(null);
  const [savingSale, setSavingSale] = useState(false);
  const [displayRevision, setDisplayRevision] = useState(0);
  const [receiptStyle, setReceiptStyle] = useState<ReceiptStyle>("eco");
  const [orderNote, setOrderNote] = useState("");
  const [now, setNow] = useState(new Date());
  const [notice, setNotice] = useState("");
  useEffect(() => () => { if (selectedPdfUrlRef.current) URL.revokeObjectURL(selectedPdfUrlRef.current); }, []);
  const [lastAdded, setLastAdded] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [customDrinkOpen, setCustomDrinkOpen] = useState(false);
  const [customDrinkName, setCustomDrinkName] = useState("");
  const [customDrinkSize, setCustomDrinkSize] = useState("16oz");
  const [customDrinkPrice, setCustomDrinkPrice] = useState("");
  const [temperature, setTemperature] = useState<"Iced" | "Hot">("Iced");
  const [sugar, setSugar] = useState<Customization["sugar"]>("100%");
  const [ice, setIce] = useState<Customization["ice"]>("Normal Ice");
  const [espressoShots, setEspressoShots] = useState(2);
  const [flavor, setFlavor] = useState("Cheese");
  const [selectedAddons, setSelectedAddons] = useState<AddOn[]>([]);
  const [customNotes, setCustomNotes] = useState("");
  const [shiftStats, setShiftStats] = useState<ShiftStats>({ sales: 0, orders: 0, members: 0, freeDrinks: 0, loading: true, error: "" });
  const DEFAULT_CASHIERS = ["Alex Catacutan", "Jojo Balboa", "Carl Barin"];
  const [cashierName, setCashierName] = useState("Alex Catacutan");
  const [cashierList, setCashierList] = useState<string[]>(DEFAULT_CASHIERS);
  const [newCashierName, setNewCashierName] = useState("");
  const [cashierPickerOpen, setCashierPickerOpen] = useState(true);
  const [pendingOnlineOrders, setPendingOnlineOrders] = useState(0);
  const [onlineOrderAlert, setOnlineOrderAlert] = useState<string | null>(null);
  const [onlineSoundEnabled, setOnlineSoundEnabled] = useState(false);
  const [liveOrdersOpen, setLiveOrdersOpen] = useState(false);
  const onlineAlertIntervalRef = useRef<number | null>(null);
  const printedOnlineOrdersRef = useRef<Set<string>>(new Set());
  const searchRef = useRef<HTMLInputElement>(null);
  const holdThankYouRef = useRef(false);
  const thankYouTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;

    async function loadLiveMenu() {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,category,image,price16,price22,available,temperature,size_small_label,size_large_label")
        .eq("available", true)
        .order("id", { ascending: true });

      if (!active) return;
      if (error) {
        console.error("POS menu sync error:", error);
        setProducts(fallbackProducts);
        return;
      }

      const allowedCategories = new Set(["Coffee", "Milky", "Matcha", "Signature", "Soda", "Fries", "Waffle"]);
      const liveProducts: Product[] = (data ?? []).flatMap((row: any) => {
        const categoryName = String(row.category ?? "").trim();
        if (!allowedCategories.has(categoryName)) return [];
        const isHot = row.temperature === "hot";
        const smallSize = String(row.size_small_label || (isHot ? "8oz" : "16oz"));
        const largeSize = row.price22 == null ? null : String(row.size_large_label || (isHot ? "12oz" : "22oz"));
        const base = {
          name: String(row.name || "").trim(),
          category: categoryName as Exclude<Category, "All" | "ADDS">,
          image: String(row.image || ""),
          bestseller: /spanish latte|biscoff matcha|syp choco boom|caramel macchiato|matcha latte/i.test(String(row.name || "")),
        };
        if (!base.name) return [];
        const variants: Product[] = [{
          id: `db-${row.id}-small`,
          ...base,
          size: smallSize,
          price: Number(row.price16 || 0),
        }];
        if (largeSize) variants.push({
          id: `db-${row.id}-large`,
          ...base,
          size: largeSize,
          price: Number(row.price22 || 0),
        });
        return variants.filter((item) => Number.isFinite(item.price) && item.price >= 0);
      });

      const liveWaffleIds = new Set(liveProducts.filter(item => item.category === "Waffle").map(item => item.name));
      const missingWaffles = fallbackProducts.filter(item => item.category === "Waffle" && !liveWaffleIds.has(item.name));
      setProducts([...liveProducts, ...missingWaffles]);
    }

    void loadLiveMenu();
    const channel = supabase
      .channel("pos-live-menu")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
        void loadLiveMenu();
      })
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((product) => {
      const categoryMatch = category === "All" || product.category === category;
      const searchMatch = !q || `${product.name} ${product.size} ${product.category}`.toLowerCase().includes(q);
      return categoryMatch && searchMatch;
    });
  }, [category, search]);

  const groupedProducts = useMemo(() => {
    const groups = new Map<string, Product[]>();

    for (const product of filteredProducts) {
      const key = `${product.category}::${product.name}`;
      const variants = groups.get(key) ?? [];
      variants.push(product);
      groups.set(key, variants);
    }

    return Array.from(groups.values()).map((variants) =>
      variants.sort((a, b) => Number.parseInt(a.size, 10) - Number.parseInt(b.size, 10)),
    );
  }, [filteredProducts]);

  const selectedVariants = useMemo(
    () =>
      selectedProduct
        ? products.filter(
            (product) =>
              product.name === selectedProduct.name &&
              product.category === selectedProduct.category,
          )
        : [],
    [selectedProduct],
  );

  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const eligibleRewardLine = cart.find((item) => item.size === "16oz" && !["Soda", "Fries", "Waffle", "ADDS"].includes(item.category));
  const loyaltyRewardDiscount = redeemFreeDrink && selectedMember && selectedMember.stamps >= 10 && eligibleRewardLine ? eligibleRewardLine.unitPrice : 0;
  const total = Math.max(0, subtotal - discount - loyaltyRewardDiscount) + (orderType === "DELIVERY" ? Math.max(0, deliveryFee) : 0);
  const change = payment === "Cash" ? Math.max(0, cash - total) : 0;
  const checkoutReady = cart.length > 0 && (payment !== "Cash" || cash >= total);

  function appendCashDigit(digit: number) {
    if (payment !== "Cash") return;
    setCash((value) => {
      const current = Math.max(0, Math.floor(value));
      const next = Number(`${current}${digit}`);
      return Number.isFinite(next) ? Math.min(next, 999999) : current;
    });
  }

  function appendCashDoubleZero() {
    if (payment !== "Cash") return;
    setCash((value) => {
      const current = Math.max(0, Math.floor(value));
      return current === 0 ? 0 : Math.min(current * 100, 999999);
    });
  }

  function removeCashDigit() {
    if (payment !== "Cash") return;
    setCash((value) => Math.floor(Math.max(0, value) / 10));
  }

  useEffect(() => {
    const savedCashiers = window.localStorage.getItem("sypCashierList");
    let availableCashiers = DEFAULT_CASHIERS;
    if (savedCashiers) {
      try {
        const parsed = JSON.parse(savedCashiers);
        if (Array.isArray(parsed)) {
          availableCashiers = Array.from(new Set([...DEFAULT_CASHIERS, ...parsed.filter((name): name is string => typeof name === "string").map((name) => name.trim()).filter(Boolean)]));
          setCashierList(availableCashiers);
        }
      } catch { /* Keep the default cashier list if saved data is invalid. */ }
    }
    const savedCashier = window.localStorage.getItem("sypCashierName");
    if (savedCashier?.trim() && availableCashiers.includes(savedCashier.trim())) setCashierName(savedCashier.trim());
    setLastReceiptHtml(window.localStorage.getItem(LAST_POS_RECEIPT_KEY) || "");
    setLastStickerHtml(window.localStorage.getItem(LAST_POS_STICKER_KEY) || "");
    try {
      const savedStickerSize = JSON.parse(window.localStorage.getItem(POS_STICKER_SIZE_KEY) || "{}");
      const isLegacyDefault = (savedStickerSize.width === 50 && savedStickerSize.height === 40) || (savedStickerSize.width === 50 && savedStickerSize.height === 70);
      if (!isLegacyDefault && Number.isFinite(savedStickerSize.width) && savedStickerSize.width >= 40 && savedStickerSize.width <= 100) setStickerWidth(savedStickerSize.width);
      if (!isLegacyDefault && Number.isFinite(savedStickerSize.height) && savedStickerSize.height >= 30 && savedStickerSize.height <= 80) setStickerHeight(savedStickerSize.height);
    } catch { /* Use the default 70 × 50 mm landscape sticker size. */ }
    setStickerSizeLoaded(true);
  }, []);

  useEffect(() => {
    if (stickerSizeLoaded) window.localStorage.setItem(POS_STICKER_SIZE_KEY, JSON.stringify({ width: stickerWidth, height: stickerHeight }));
  }, [stickerWidth, stickerHeight, stickerSizeLoaded]);

  const updateCashierName = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    setCashierName(clean);
    window.localStorage.setItem("sypCashierName", clean);
  };

  const addCashierName = () => {
    const clean = newCashierName.trim().replace(/\\s+/g, " ");
    if (!clean) return;
    if (cashierList.some((name) => name.toLowerCase() === clean.toLowerCase())) {
      updateCashierName(cashierList.find((name) => name.toLowerCase() === clean.toLowerCase()) || clean);
      setNewCashierName("");
      return;
    }
    const next = [...cashierList, clean];
    setCashierList(next);
    window.localStorage.setItem("sypCashierList", JSON.stringify(next));
    updateCashierName(clean);
    setNewCashierName("");
  };

  useEffect(() => {
    const saved = window.localStorage.getItem("sypOnlineSoundEnabled");
    setOnlineSoundEnabled(saved === "1");
    try {
      const printed = JSON.parse(window.localStorage.getItem("sypPrintedOnlineOrders") || "[]") as string[];
      printedOnlineOrdersRef.current = new Set(printed.slice(-100));
    } catch {
      printedOnlineOrdersRef.current = new Set();
    }
  }, []);

  useEffect(() => {
    let active = true;

    const refreshPendingCount = async () => {
      const { count, error } = await supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      if (!error && active) setPendingOnlineOrders(count ?? 0);
    };

    const fetchAndPrintOrder = async (order: OnlineOrderRow) => {
      if (printedOnlineOrdersRef.current.has(order.order_number)) return;
      const { data: items, error } = await supabase
        .from("order_items")
        .select("product_name,size,price,quantity,line_total,temperature")
        .eq("order_id", order.id)
        .order("id", { ascending: true });
      if (error) {
        console.error("Unable to load online order items:", error);
        return;
      }
      const printed = printOnlineOrderReceipt(order, (items ?? []) as OnlineOrderItemRow[], cashierName);
      if (printed) {
        printedOnlineOrdersRef.current.add(order.order_number);
        window.localStorage.setItem("sypPrintedOnlineOrders", JSON.stringify(Array.from(printedOnlineOrdersRef.current).slice(-100)));
      }
    };

    void refreshPendingCount();
    const poll = window.setInterval(refreshPendingCount, 20000);
    const channel = supabase
      .channel("syp-pos-live-orders")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, (payload) => {
        const order = payload.new as OnlineOrderRow;
        setPendingOnlineOrders((value) => value + 1);
        setOnlineOrderAlert(order.order_number || "NEW ONLINE ORDER");
        if (onlineSoundEnabled) playOnlineOrderTone();
        if (onlineAlertIntervalRef.current) window.clearInterval(onlineAlertIntervalRef.current);
        onlineAlertIntervalRef.current = window.setInterval(() => {
          if (onlineSoundEnabled) playOnlineOrderTone();
        }, 6500);
        window.setTimeout(() => void fetchAndPrintOrder(order), 900);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, () => void refreshPendingCount())
      .subscribe();

    return () => {
      active = false;
      window.clearInterval(poll);
      if (onlineAlertIntervalRef.current) window.clearInterval(onlineAlertIntervalRef.current);
      void supabase.removeChannel(channel);
    };
  }, [cashierName, onlineSoundEnabled]);

  const acknowledgeOnlineOrder = () => {
    setOnlineOrderAlert(null);
    if (onlineAlertIntervalRef.current) {
      window.clearInterval(onlineAlertIntervalRef.current);
      onlineAlertIntervalRef.current = null;
    }
  };

  const toggleOnlineSound = () => {
    const next = !onlineSoundEnabled;
    setOnlineSoundEnabled(next);
    window.localStorage.setItem("sypOnlineSoundEnabled", next ? "1" : "0");
    if (next) playOnlineOrderTone();
  };

  useEffect(() => {
    // Keep the completed-sale screen on the customer monitor for a full
    // 10 seconds, regardless of whether printing is enabled, cancelled,
    // blocked, or already finished.
    if (holdThankYouRef.current) return;

    const snapshot: LiveOrderSnapshot = {
      mode: "cart",
      items: cart.map((item) => ({
        name: item.name,
        size: item.size,
        qty: item.qty,
        unitPrice: item.unitPrice,
        image: item.image,
        details: item.category === "Fries"
          ? String(item.customization.flavor || "")
          : [item.customization.temperature, `${item.customization.sugar} sugar`, item.customization.ice].filter(Boolean).join(" · "),
      })),
      subtotal,
      discount: discount + loyaltyRewardDiscount,
      total,
      customerName: selectedMember?.name || customerQuery.trim() || undefined,
      memberCode: selectedMember?.member_code || undefined,
      memberStamps: selectedMember?.stamps ?? undefined,
      paymentMethod: payment,
      cashReceived: payment === "Cash" ? cash : undefined,
      changeDue: payment === "Cash" ? change : undefined,
      amountDue: payment === "Cash" ? Math.max(0, total - cash) : 0,
      orderType,
      deliveryAddress: orderType === "DELIVERY" ? deliveryAddress.trim() : undefined,
      deliveryLandmark: orderType === "DELIVERY" ? deliveryLandmark.trim() : undefined,
      deliveryFee: orderType === "DELIVERY" ? deliveryFee : 0,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(LIVE_ORDER_KEY, JSON.stringify(snapshot));
    publishCafeEvent("live-order", snapshot);
  }, [cart, subtotal, discount, loyaltyRewardDiscount, total, selectedMember, customerQuery, payment, cash, change, displayRevision, orderType, deliveryAddress, deliveryLandmark, deliveryFee]);

  const applyManualDiscount = (amount: number, reason: DiscountReason = discountReason) => {
    const safeAmount = Math.max(0, Math.min(subtotal, Math.round(amount)));
    setDiscount(safeAmount);
    setDiscountReason(safeAmount > 0 ? (reason === "None" ? "Manager Adjustment" : reason) : "None");
  };

  const applyPercentDiscount = (percent: number) => {
    applyManualDiscount(subtotal * (percent / 100));
  };

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);


  const showMemberDirectory = async () => {
    if (selectedMember) return;
    setMemberSearching(true);
    setMemberSearchError("");
    try {
      setMemberResults(await listCloudMembers(20));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown member loading error";
      setMemberResults([]);
      setMemberSearchError(message);
      setNotice("Hindi ma-load ang members. Patakbuhin ang Build 21.1 SQL sa Supabase, then refresh.");
    } finally {
      setMemberSearching(false);
    }
  };

  useEffect(() => {
    const query = customerQuery.trim();
    if (selectedMember && (query === selectedMember.name || query === selectedMember.member_code || query === selectedMember.mobile)) {
      setMemberResults([]);
      return;
    }
    if (!query) return;

    const timer = window.setTimeout(async () => {
      setMemberSearching(true);
      setMemberSearchError("");
      try {
        setMemberResults(await searchCloudMembers(query));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown member search error";
        setMemberResults([]);
        setMemberSearchError(message);
      } finally {
        setMemberSearching(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [customerQuery, selectedMember]);

  const loadShiftStats = async () => {
    const { start, end } = getBusinessShiftRange(new Date());
    setShiftStats((current) => ({ ...current, loading: true, error: "" }));

    const { data, error } = await supabase
      .from("orders")
      .select("id,total,customer_id,status,created_at")
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString())
      .eq("status", "completed");

    if (error) {
      setShiftStats((current) => ({ ...current, loading: false, error: error.message }));
      return;
    }

    const rows = data ?? [];
    const identifiedMembers = new Set(rows.map((row) => row.customer_id).filter(Boolean));
    setShiftStats({
      sales: rows.reduce((sum, row) => sum + Number(row.total || 0), 0),
      orders: rows.length,
      members: identifiedMembers.size,
      freeDrinks: 0,
      loading: false,
      error: "",
    });
  };

  useEffect(() => {
    void loadShiftStats();
    const refresh = window.setInterval(() => void loadShiftStats(), 30000);
    return () => window.clearInterval(refresh);
  }, []);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (typing) return;

      const map: Record<string, Category> = { F1: "Coffee", F2: "Matcha", F3: "Milky", F4: "Soda" };
      if (map[event.key]) {
        event.preventDefault();
        setCategory(map[event.key]);
      }
      if (event.key === "Escape") {
        setCart([]);
        setCash(0);
        setDiscount(0);
        setDiscountReason("None");
        setCustomDiscount("");
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const openCustomizer = (product: Product) => {
    setSelectedProduct(product);
    setTemperature(product.name.startsWith("Hot ") ? "Hot" : "Iced");
    setSugar("100%");
    setIce("Normal Ice");
    setEspressoShots(product.category === "Coffee" || product.category === "Signature" ? 2 : 0);
    setFlavor("Cheese");
    setSelectedAddons([]);
    setCustomNotes("");
  };

  const addCustomDrinkToCart = () => {
    const name = customDrinkName.trim();
    const size = customDrinkSize.trim();
    const price = Number(customDrinkPrice);
    if (!name || !size || customDrinkPrice.trim() === "" || !Number.isFinite(price) || price < 0) {
      setNotice("Ilagay ang drink name, size, at valid na presyo.");
      window.setTimeout(() => setNotice(""), 2200);
      return;
    }
    const product: Product = {
      id: `custom-drink-${Date.now()}`,
      name,
      size,
      price,
      category: "Coffee",
      image: "/products/iced-americano-official.webp",
    };
    const customization: Customization = {
      temperature: "Iced",
      sugar: "100%",
      ice: "Normal Ice",
      espressoShots: 0,
      addons: [],
      notes: "CUSTOM DRINK",
    };
    setCart((current) => [...current, {
      ...product,
      lineId: `${product.id}-line`,
      qty: 1,
      unitPrice: price,
      customization,
    }]);
    setCustomDrinkName("");
    setCustomDrinkSize("16oz");
    setCustomDrinkPrice("");
    setCustomDrinkOpen(false);
    setNotice(`${name} ${size} added to cart`);
    window.setTimeout(() => setNotice(""), 1500);
  };

  const closeCustomizer = () => setSelectedProduct(null);

  const toggleAddon = (addon: AddOn) => {
    setSelectedAddons((current) => current.some((item) => item.id === addon.id)
      ? current.filter((item) => item.id !== addon.id)
      : [...current, addon]);
  };

  const customizationPrice = selectedProduct
    ? selectedProduct.price + selectedAddons.reduce((sum, addon) => sum + addon.price, 0)
    : 0;

  const addCustomizedProduct = () => {
    if (!selectedProduct) return;
    const customization: Customization = {
      temperature,
      sugar,
      ice,
      espressoShots,
      flavor: selectedProduct.category === "Fries" ? flavor : undefined,
      addons: selectedAddons,
      notes: customNotes.trim(),
    };
    const signature = JSON.stringify(customization);
    const existing = cart.find((item) => item.id === selectedProduct.id && JSON.stringify(item.customization) === signature);

    setLastAdded(selectedProduct.id);
    setNotice(`${selectedProduct.name} ${selectedProduct.size} added to cart`);
    window.setTimeout(() => setLastAdded(null), 260);
    window.setTimeout(() => setNotice(""), 1500);

    if (existing) {
      setCart((current) => current.map((item) => item.lineId === existing.lineId ? { ...item, qty: item.qty + 1 } : item));
    } else {
      setCart((current) => [...current, {
        ...selectedProduct,
        lineId: `${selectedProduct.id}-${Date.now()}`,
        qty: 1,
        unitPrice: customizationPrice,
        customization,
      }]);
    }
    closeCustomizer();
  };

  const updateQty = (lineId: string, delta: number) => {
    setCart((current) => current
      .map((item) => item.lineId === lineId ? { ...item, qty: item.qty + delta } : item)
      .filter((item) => item.qty > 0));
  };

  const resetSale = () => {
    setCart([]);
    setCash(0);
    setDiscount(0);
    setDiscountReason("None");
    setCustomDiscount("");
    setOrderNote("");
    setOrderType("WALK-IN");
    setDeliveryMobile("");
    setDeliveryAddress("");
    setDeliveryLandmark("");
    setDeliveryFee(30);
    setNotice("Cart cleared");
    window.setTimeout(() => setNotice(""), 1200);
  };

  const completeSale = async () => {
    if (!checkoutReady || savingSale) return;

    setSavingSale(true);
    setNotice("Saving sale to Supabase...");

    // Reserve one combined sticker preview window during the checkout click.
    const reservedPrintWindow: Window | null = autoPrint
      ? window.open("", "_blank", "width=420,height=780")
      : null;

    const completedAt = new Date();
    const receiptNo = createReceiptNumber(completedAt);
    const queueNo = makeQueueNumber(completedAt);

    const deliveryName = customerQuery.trim() || selectedMember?.name?.trim() || "DELIVERY CUSTOMER";
    const enteredDeliveryMobile = deliveryMobile.replace(/\D/g, "").trim();
    // Delivery mobile is optional; use the POS fallback when the customer has no number.
    const normalizedDeliveryMobile = enteredDeliveryMobile || "09999999999";
    if (orderType === "DELIVERY") {
      if (!customerQuery.trim() && !selectedMember?.name?.trim()) {
        setNotice("Delivery order needs the customer name.");
        setSavingSale(false);
        if (reservedPrintWindow && !reservedPrintWindow.closed) reservedPrintWindow.close();
        return;
      }
      if (!deliveryAddress.trim()) {
        setNotice("Delivery address is required.");
        setSavingSale(false);
        if (reservedPrintWindow && !reservedPrintWindow.closed) reservedPrintWindow.close();
        return;
      }
    }

    let memberForReceipt = selectedMember;
    let rewardWasClaimed = false;

    const saleItems = cart.map((item) => ({
      productId: null,
      name: item.name,
      size: item.size,
      price: Number(item.unitPrice),
      quantity: Number(item.qty),
      temperature: item.customization.temperature.toLowerCase(),
      basePrice: Number(item.price),
      addOns: item.customization.addons.map((addon) => ({
        id: null,
        name: addon.name,
        price: Number(addon.price),
        group: "POS",
      })),
      details:
        item.category === "Fries"
          ? String(item.customization.flavor || "")
          : [
              item.customization.temperature,
              `${item.customization.sugar} sugar`,
              item.customization.ice,
              item.customization.notes,
            ]
              .filter(Boolean)
              .join(" · "),
    }));

    if (orderType === "DELIVERY" && deliveryFee > 0) {
      saleItems.push({
        productId: null,
        name: "Delivery Fee",
        size: "Delivery",
        price: Number(deliveryFee),
        quantity: 1,
        temperature: "regular",
        basePrice: Number(deliveryFee),
        addOns: [],
        details: "Delivery charge",
      });
    }

    try {
      const memberMobile =
        selectedMember?.mobile?.replace(/\s+/g, "").trim() || "";
      const validMemberMobile =
        orderType === "DELIVERY"
          ? normalizedDeliveryMobile
          : (/^09\d{9}$/.test(memberMobile) ? memberMobile : "09999999999");
      const memberName =
        selectedMember?.name?.trim() ||
        customerQuery.trim() ||
        (orderType === "DELIVERY" ? deliveryName : "IN-STORE GUEST");
      const saleNotes = [
        orderNote.trim(),
        orderType === "DELIVERY" ? `DELIVERY CUSTOMER: ${deliveryName}` : "",
        orderType === "DELIVERY" ? `DELIVERY MOBILE: ${normalizedDeliveryMobile}` : "",
        orderType === "DELIVERY" ? `DELIVERY ADDRESS: ${deliveryAddress.trim()}` : "",
        orderType === "DELIVERY" && deliveryLandmark.trim() ? `LANDMARK: ${deliveryLandmark.trim()}` : "",
      ].filter(Boolean).join("\n");

      const { data: savedRows, error: saveError } = await supabase.rpc(
        "create_pos_sale",
        {
          p_receipt_no: receiptNo,
          p_queue_no: queueNo,
          p_customer_name: memberName,
          p_mobile: validMemberMobile,
          p_member_code: selectedMember?.member_code || null,
          p_payment_method: payment.toLowerCase(),
          p_subtotal: subtotal + (orderType === "DELIVERY" ? deliveryFee : 0),
          p_discount: discount + loyaltyRewardDiscount,
          p_discount_reason: redeemFreeDrink
            ? discount > 0
              ? `${discountReason} + Free Drink Reward`
              : "Free Drink Reward"
            : discountReason,
          p_total: total,
          p_cash_received: payment === "Cash" ? cash : total,
          p_change_due: payment === "Cash" ? change : 0,
          p_cashier: cashierName.trim() || "Alex",
          p_notes: saleNotes,
          p_items: saleItems,
        },
      );

      if (saveError) {
        throw new Error(
          [
            saveError.message,
            saveError.details,
            saveError.hint,
            saveError.code,
          ]
            .filter(Boolean)
            .join(" | ") || "Unable to save POS sale.",
        );
      }

      const savedSale = Array.isArray(savedRows) ? savedRows[0] : savedRows;
      if (!savedSale?.order_id) {
        throw new Error("Supabase did not return a saved POS order ID.");
      }

      // Notify in the background so Messenger/Telegram network latency does not
      // delay opening the sticker print preview after the sale is saved.
      void (async () => {
        try {
          const { error: notificationError } = await supabase.functions.invoke(
            "send-admin-push",
            {
              body: {
                record: {
                  id: Number(savedSale.order_id),
                  order_number: receiptNo,
                  pos_receipt_no: receiptNo,
                  queue_no: queueNo,
                  order_source: "pos",
                  order_type: orderType.toLowerCase(),
                  customer_name: memberName,
                  cashier: cashierName.trim() || "Alex",
                  payment_method: payment,
                  total,
                  address: orderType === "DELIVERY" ? deliveryAddress.trim() : "",
                  landmark: orderType === "DELIVERY" ? deliveryLandmark.trim() : "",
                  created_at: completedAt.toISOString(),
                  items: cart.map((item) => ({
                    product_name: item.name,
                    size: item.size,
                    quantity: item.qty,
                    line_total: Number(item.unitPrice) * Number(item.qty),
                  })),
                },
              },
            },
          );
          if (notificationError) {
            console.error("POS sale saved, but notification failed:", notificationError);
          }
        } catch (notificationError) {
          console.error("POS sale saved, but notification failed:", notificationError);
        }
      })();


      // Loyalty changes only after the sale itself is safely recorded.
      if (redeemFreeDrink && selectedMember) {
        if (!eligibleRewardLine || selectedMember.stamps < 10) {
          throw new Error(
            "Free drink claim requires 10 stamps and one eligible 16oz drink in the cart.",
          );
        }

        memberForReceipt = await claimCloudFreeDrink(
          selectedMember.member_code,
          receiptNo,
          cashierName.trim() || "Alex",
        );
        rewardWasClaimed = true;
        setSelectedMember(memberForReceipt);
      } else if (
        addStamp &&
        selectedMember &&
        cart.some(
          (item) => item.category !== "Soda" && item.category !== "ADDS",
        )
      ) {
        try {
          memberForReceipt = await addCloudStamp(
            selectedMember.member_code,
            1,
          );
          setSelectedMember(memberForReceipt);
        } catch (loyaltyError) {
          console.error("Sale saved but loyalty update failed:", loyaltyError);
          setNotice(
            "Sale saved. Loyalty stamp failed; you may add it manually.",
          );
        }
      }

      const quote = chooseReceiptQuote(completedAt);
      const seasonalTheme = getSeasonalReceiptTheme(completedAt);
      const stampWasAdded = Boolean(
        !rewardWasClaimed &&
          addStamp &&
          selectedMember &&
          cart.some(
            (item) =>
              item.category !== "Soda" && item.category !== "ADDS",
          ),
      );
      const qrTarget = memberForReceipt
        ? `${window.location.origin}/member-login?identity=${encodeURIComponent(
            memberForReceipt.member_code,
          )}&source=receipt&receipt=${encodeURIComponent(receiptNo)}`
        : `${window.location.origin}/member-register?source=receipt&receipt=${encodeURIComponent(
            receiptNo,
          )}`;

      const receiptHtml = buildReceiptHtml({
        receiptNo,
        completedAt,
        cart,
        subtotal,
        discount: discount + loyaltyRewardDiscount,
        discountReason: rewardWasClaimed
          ? discount > 0
            ? `${discountReason} + Free Drink Reward`
            : "Free Drink Reward"
          : discountReason,
        total,
        payment,
        cash,
        change,
        customerQuery: memberForReceipt
          ? `${memberForReceipt.name} (${memberForReceipt.member_code})`
          : customerQuery,
        cashierName: cashierName.trim() || "Alex",
        addStamp,
        orderNote,
        receiptStyle,
        quote,
        seasonalTheme,
        qrTarget,
        member: memberForReceipt,
        stampWasAdded,
        rewardWasClaimed,
        rewardDiscount: loyaltyRewardDiscount,
        orderType,
        deliveryMobile: normalizedDeliveryMobile,
        deliveryAddress: deliveryAddress.trim(),
        deliveryLandmark: deliveryLandmark.trim(),
        deliveryFee: orderType === "DELIVERY" ? deliveryFee : 0,
      });

      setLastReceiptHtml(receiptHtml);
      window.localStorage.setItem(LAST_POS_RECEIPT_KEY, receiptHtml);
      const stickerHtml = buildStickerHtml({
        receiptNo,
        queueNo,
        completedAt,
        cart,
        customerName: memberForReceipt?.name || customerQuery.trim() || "OUR KA-SYP",
        orderNote,
        quote,
        stickerWidth,
        stickerHeight,
      });
      setLastStickerHtml(stickerHtml);
      window.localStorage.setItem(LAST_POS_STICKER_KEY, stickerHtml);

      const orderItems: LiveOrderItem[] = cart.map((item) => ({
        name: item.name,
        size: item.size,
        qty: item.qty,
        unitPrice: item.unitPrice,
        image: item.image,
        details:
          item.category === "Fries"
            ? String(item.customization.flavor || "")
            : [
                item.customization.temperature,
                `${item.customization.sugar} sugar`,
                item.customization.ice,
                item.customization.notes,
              ]
                .filter(Boolean)
                .join(" · "),
      }));

      const finishedSnapshot: LiveOrderSnapshot = {
        mode: "thank-you",
        queueNo,
        receiptNo,
        items: orderItems,
        subtotal,
        discount: discount + loyaltyRewardDiscount,
        total,
        customerName:
          memberForReceipt?.name || customerQuery.trim() || undefined,
        memberCode: memberForReceipt?.member_code || undefined,
        memberStamps: memberForReceipt?.stamps ?? undefined,
        paymentMethod: payment,
        cashReceived: payment === "Cash" ? cash : undefined,
        changeDue: payment === "Cash" ? change : undefined,
        amountDue: 0,
        orderType,
        deliveryAddress: orderType === "DELIVERY" ? deliveryAddress.trim() : undefined,
        deliveryLandmark: orderType === "DELIVERY" ? deliveryLandmark.trim() : undefined,
        deliveryFee: orderType === "DELIVERY" ? deliveryFee : 0,
        stampAdded: stampWasAdded,
        rewardClaimed: rewardWasClaimed,
        updatedAt: completedAt.toISOString(),
      };

      const kitchenOrder: KitchenOrder = {
        ...finishedSnapshot,
        id: receiptNo,
        queueNo,
        receiptNo,
        status: "new",
        createdAt: completedAt.toISOString(),
        note: orderType === "DELIVERY"
          ? [
              "DELIVERY ORDER",
              `Customer: ${deliveryName}`,
              `Mobile: ${normalizedDeliveryMobile}`,
              `Address: ${deliveryAddress.trim()}`,
              deliveryLandmark.trim() ? `Landmark: ${deliveryLandmark.trim()}` : "",
              orderNote.trim() ? `Notes: ${orderNote.trim()}` : "",
            ].filter(Boolean).join("\n")
          : orderNote.trim() || undefined,
      };

      const existingOrders: KitchenOrder[] = JSON.parse(
        window.localStorage.getItem(KITCHEN_ORDERS_KEY) || "[]",
      );
      window.localStorage.setItem(
        KITCHEN_ORDERS_KEY,
        JSON.stringify([kitchenOrder, ...existingOrders].slice(0, 100)),
      );
      // Lock the customer display before opening the print dialog so the
      // THANK YOU screen appears immediately after a successful checkout.
      holdThankYouRef.current = true;
      if (thankYouTimerRef.current) {
        window.clearTimeout(thankYouTimerRef.current);
      }

      window.localStorage.setItem(
        LIVE_ORDER_KEY,
        JSON.stringify(finishedSnapshot),
      );
      publishCafeEvent("kitchen-order", kitchenOrder);
      publishCafeEvent("live-order", finishedSnapshot);

      // One print dialog contains both sticker sizes. The Epson receipt is
      // sent only after this single combined preview has finished/closed.
      if (autoPrint) {
        void (async () => {
          try {
            if (!reservedPrintWindow || reservedPrintWindow.closed) {
              throw new Error("Hindi mabuksan ang sticker print preview. I-check kung naka-block ang pop-up.");
            }

            const combinedStickerHtml = secondPrintImage
              ? buildCombinedCupStickerHtml(stickerHtml, secondPrintImage, stickerWidth, stickerHeight)
              : stickerHtml;
            reservedPrintWindow.document.open();
            reservedPrintWindow.document.write(combinedStickerHtml);
            reservedPrintWindow.document.close();

            setNotice(secondPrintImage
              ? "Isang print preview ang bukas para sa dalawang sticker (70×50 landscape at 50×70 portrait). Isara ang preview pagkatapos mag-print para automatic ang Epson receipt."
              : "Sticker print preview opened. Automatic ang receipt pagkatapos isara ang preview.");

            await new Promise<void>((resolve) => {
              let finished = false;
              let closeCheck = 0;
              const finish = () => {
                if (finished) return;
                finished = true;
                window.removeEventListener("message", onPrintFinished);
                window.clearInterval(closeCheck);
                resolve();
              };
              const onPrintFinished = (event: MessageEvent) => {
                if (
                  event.source === reservedPrintWindow &&
                  event.origin === window.location.origin &&
                  event.data?.type === "SYP_STICKER_PRINT_FINISHED"
                ) finish();
              };
              window.addEventListener("message", onPrintFinished);
              closeCheck = window.setInterval(() => {
                if (reservedPrintWindow.closed) finish();
              }, 300);
            });

            if (reservedPrintWindow && !reservedPrintWindow.closed) reservedPrintWindow.close();
            setNotice("Sticker print preview closed. Sending receipt to Epson...");
            await printReceiptDirectQz(receiptHtml, "SYP Receipt " + receiptNo);
            setNotice("Receipt sent to Epson. Refreshing POS...");
            window.setTimeout(() => window.location.reload(), 1800);
          } catch (error) {
            console.error("POS print flow failed:", error);
            if (reservedPrintWindow && !reservedPrintWindow.closed) reservedPrintWindow.close();
            setNotice("Sale saved, pero may print error: " + String((error as any)?.message || error) + ". Gamitin ang Reprint Last Sticker / Receipt.");
          }
        })();
      } else {
        if (reservedPrintWindow && !reservedPrintWindow.closed) reservedPrintWindow.close();
      }

      thankYouTimerRef.current = window.setTimeout(() => {
        holdThankYouRef.current = false;
        thankYouTimerRef.current = null;
        // Publish the latest cart state after the fixed standby period.
        setDisplayRevision((value) => value + 1);
      }, 10_000);

      setNotice(
        `SAVED • Queue ${queueNo} • ${money(total)} • ${receiptNo}${
          rewardWasClaimed
            ? " • FREE DRINK CLAIMED"
            : memberForReceipt && stampWasAdded
              ? ` • ${memberForReceipt.stamps}/10 stamps`
              : ""
        }`,
      );

      window.setTimeout(() => void loadShiftStats(), 500);
      window.setTimeout(() => {
        setCart([]);
        setCash(0);
        setDiscount(0);
        setDiscountReason("None");
        setCustomDiscount("");
        setOrderNote("");
        setOrderType("WALK-IN");
        setDeliveryMobile("");
        setDeliveryAddress("");
        setDeliveryLandmark("");
        setDeliveryFee(30);
        setCustomerQuery("");
        setSelectedMember(null);
        setRedeemFreeDrink(false);
        setMemberResults([]);
        setNotice("");
      }, 1800);
    } catch (cause) {
      if (reservedPrintWindow && !reservedPrintWindow.closed) {
        reservedPrintWindow.close();
      }
      const message =
        cause instanceof Error ? cause.message : "Unable to save POS sale.";
      console.error("POS sale failed:", cause);
      setNotice(`SALE NOT SAVED: ${message}`);
    } finally {
      setSavingSale(false);
    }
  };

  return (
    <main className="pos-shell">
      {cashierPickerOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="cashier-picker-title" style={{ position: "fixed", inset: 0, zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "rgba(8, 12, 10, .88)", backdropFilter: "blur(8px)" }}>
          <section style={{ width: "min(100%, 440px)", padding: 28, borderRadius: 22, background: "#171d19", color: "#fff", border: "1px solid rgba(255,255,255,.14)", boxShadow: "0 24px 80px rgba(0,0,0,.45)" }}>
            <div style={{ color: "#b7d6a6", fontSize: 12, fontWeight: 900, letterSpacing: ".18em", textAlign: "center" }}>SYP ON CAFÉ · POS</div>
            <h2 id="cashier-picker-title" style={{ margin: "10px 0 6px", textAlign: "center", fontSize: 27, fontWeight: 950 }}>WHO IS THE CASHIER?</h2>
            <p style={{ margin: "0 0 22px", textAlign: "center", color: "#b9c2bc", fontSize: 14 }}>Piliin muna kung sino ang naka-duty bago mag-start.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              {cashierList.map((name) => (
                <button key={name} type="button" onClick={() => updateCashierName(name)} aria-pressed={cashierName === name} style={{ minHeight: 64, borderRadius: 14, border: cashierName === name ? "2px solid #b7d6a6" : "1px solid #536057", background: cashierName === name ? "#314334" : "#222b25", color: "#fff", fontSize: 15, fontWeight: 900, cursor: "pointer" }}>
                  {cashierName === name ? "✓ " : ""}{name}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <input value={newCashierName} onChange={(event) => setNewCashierName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addCashierName(); }} placeholder="Add custom cashier full name" aria-label="New cashier full name" style={{ flex: 1, minWidth: 0, padding: "13px 14px", borderRadius: 12, border: "1px solid #536057", background: "#0e1510", color: "#fff", fontSize: 14 }} />
              <button type="button" onClick={addCashierName} style={{ padding: "0 18px", borderRadius: 12, border: 0, background: "#e8bd5d", color: "#172018", fontWeight: 900 }}>+ ADD</button>
            </div>
            <button type="button" onClick={() => setCashierPickerOpen(false)} style={{ width: "100%", minHeight: 52, marginTop: 18, border: 0, borderRadius: 14, background: "#c8e0b7", color: "#172018", fontSize: 16, fontWeight: 950, cursor: "pointer" }}>CONTINUE TO POS</button>
          </section>
        </div>
      )}
      {notice && <div className="pos-toast" role="status">✓ {notice}</div>}
      {liveOrdersOpen && (
        <div className="live-orders-overlay" role="dialog" aria-modal="true" aria-label="Live online orders">
          <section className="live-orders-window">
            <header>
              <div><span>ONLINE ORDER CENTER</span><strong>Live Orders</strong><small>Manage orders without leaving the POS.</small></div>
              <div className="live-orders-window-actions">
                <button onClick={() => { const frame = document.getElementById("live-orders-frame") as HTMLIFrameElement | null; if (frame) frame.src = frame.src; }}>↻ Refresh</button>
                <a href="/admin" target="_blank" rel="noreferrer">Open full screen</a>
                <button className="close-live-orders" onClick={() => setLiveOrdersOpen(false)} aria-label="Close live orders">×</button>
              </div>
            </header>
            <iframe id="live-orders-frame" src="/admin" title="SYP ON CAFÉ Live Orders" />
          </section>
        </div>
      )}
      {onlineOrderAlert && (
        <div className="online-order-alert" role="alert">
          <div><span>NEW ONLINE ORDER</span><strong>{onlineOrderAlert}</strong><small>Receipt sent to printer. Open Live Orders to accept.</small></div>
          <button onClick={acknowledgeOnlineOrder}>ACKNOWLEDGE</button>
        </div>
      )}
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark">S</div>
          <div className="brand-copy">
            <h1>SYP ON CAFÉ POS</h1>
            <p>Street · Iced · Brewed</p>
          </div>
        </div>

        <label className="global-search">
          <span className="search-icon">⌕</span>
          <input ref={searchRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products... e.g. Spanish Latte, Matcha, Soda" />
          <kbd>⌘K</kbd>
        </label>

        <div className="display-tools">
          <a href="/customer-display" target="_blank" rel="noreferrer">Customer Display</a>
          <a href="/kitchen" target="_blank" rel="noreferrer">Kitchen</a>
          <a href="/online-order" target="_blank" rel="noreferrer">Online Orders</a>
          <a href="/rider" target="_blank" rel="noreferrer">Rider</a>
        </div>
        <label className="cashier-card" title="Edit cashier name">
          <div className="avatar">{(cashierName.trim()[0] || "A").toUpperCase()}</div>
          <div className="cashier-copy">
            <span>Cashier</span>
            <select
              value={cashierName}
              onChange={(event) => updateCashierName(event.target.value)}
              aria-label="Select cashier"
            >
              {cashierList.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>
        </label>
        <div className="clock">
          <strong>{now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</strong>
          <span>{now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
        </div>
      </header>

      <section className="workspace">
        <aside className="categories-panel">
          <div className="section-label">CATEGORIES</div>
          <div className="category-list">
            {categories.map((item) => (
              <button key={item} onClick={() => setCategory(item)} className={`category-button ${category === item ? "active" : ""}`}>
                <span className="category-icon">{categoryIcon(item)}</span>
                <span><strong>{item === "All" ? "All Products" : item}</strong><small>{countCategory(item, products)} items</small></span>
              </button>
            ))}
          </div>
          <div className="top-seller-card">
            <div className="top-seller-title">♛ TOP SELLERS</div>
            <strong>Spanish Latte</strong>
            <span>48 cups today</span>
            <div className="mini-chart"><i /><i /><i /><i /><i /><i /><i /><i /></div>
          </div>
        </aside>

        <section className="products-panel">
          <div className="panel-heading">
            <div><h2>{category === "All" ? "ALL PRODUCTS" : category.toUpperCase()}</h2><p>{groupedProducts.length} products</p></div>
            <div className="view-toggle"><button className="active">▦ Grid</button><button>☷ List</button><button type="button" onClick={() => setCustomDrinkOpen(true)} style={{ whiteSpace: "nowrap", fontWeight: 800 }}>＋ Customized Drink</button></div>
          </div>
          <div className="product-grid">
            {groupedProducts.map((variants) => {
              const product = variants[0];
              const sizeText = variants.map((variant) => variant.size).join(" / ");
              const priceText =
                variants.length > 1
                  ? `${money(Math.min(...variants.map((variant) => variant.price)))}–${money(Math.max(...variants.map((variant) => variant.price)))}`
                  : money(product.price);

              return (
                <article
                  className={`product-card ${variants.some((variant) => lastAdded === variant.id) ? "just-added" : ""}`}
                  key={`${product.category}-${product.name}`}
                  onClick={() => openCustomizer(product)}
                >
                  {variants.some((variant) => variant.bestseller) && <span className="product-badge">BEST SELLER</span>}
                  <div className="product-image"><img src={product.image} alt={product.name} /></div>
                  <div className="product-info">
                    <h3>{product.name}</h3>
                    <p>{sizeText}</p>
                    <div>
                      <strong>{priceText}</strong>
                      <button
                        aria-label={`Choose size for ${product.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          openCustomizer(product);
                        }}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="cart-panel">
          <div className="panel-heading cart-heading">
            <div><h2>CART <span>({itemCount} items)</span></h2></div>
            <button className="clear-cart" onClick={resetSale}>Clear Cart</button>
          </div>
          <div className="cart-items">
            {cart.length === 0 ? (
              <div className="empty-cart"><div className="bag-icon">☕</div><h3>Ready for your next order</h3><p>Tap any product to begin.</p><div className="empty-hint"><span>F1 Coffee</span><span>F2 Matcha</span><span>⌘K Search</span></div></div>
            ) : cart.map((item) => (
              <div className="cart-item smart-cart-item" key={item.lineId}>
                <img src={item.image} alt="" />
                <div className="cart-main">
                  <strong>{item.name}</strong>
                  <span>{item.size} · {item.customization.temperature}</span>
                  {item.category === "Fries" ? (
                    <small>{item.customization.flavor}</small>
                  ) : (
                    <small>{item.customization.sugar} sugar · {item.customization.ice}{item.customization.espressoShots > 0 ? ` · ${item.customization.espressoShots} shots` : ""}</small>
                  )}
                  {item.customization.addons.length > 0 && <small className="cart-addons">+ {item.customization.addons.map((addon) => addon.name).join(" · ")}</small>}
                  {item.customization.notes && <small className="cart-note">“{item.customization.notes}”</small>}
                  <b className="unit-price">{money(item.unitPrice)} each</b>
                </div>
                <div className="qty-control"><button onClick={() => updateQty(item.lineId, -1)}>−</button><b>{item.qty}</b><button onClick={() => updateQty(item.lineId, 1)}>+</button></div>
                <strong className="line-total">{money(item.unitPrice * item.qty)}</strong>
                <button className="remove" onClick={() => updateQty(item.lineId, -item.qty)}>×</button>
              </div>
            ))}
          </div>
          <div className="cart-summary">
            <input value={orderNote} onChange={(event) => setOrderNote(event.target.value)} placeholder="Add order note (optional)..." />
            <div><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            <details className="manual-discount-disclosure">
              <summary>
                <span>DISCOUNT {discount > 0 ? `· ACTIVE: -${money(discount)}` : "· TAP TO APPLY"}</span>
                <strong>{discount > 0 ? "EDIT" : "＋"}</strong>
              </summary>
              <div className="manual-discount-panel">
                <div className="manual-discount-heading"><span>MANUAL DISCOUNT</span><strong>- {money(discount)}</strong></div>
                <div className="discount-quick-buttons">
                  {[5, 10, 20, 50].map((amount) => <button type="button" key={amount} onClick={() => applyManualDiscount(amount)}>₱{amount}</button>)}
                  {[5, 10, 15, 20].map((percent) => <button type="button" key={`${percent}%`} onClick={() => applyPercentDiscount(percent)}>{percent}%</button>)}
                </div>
                <div className="discount-custom-row">
                  <input inputMode="decimal" value={customDiscount} onChange={(event) => setCustomDiscount(event.target.value.replace(/[^0-9.]/g, ""))} placeholder="Custom ₱" />
                  <button type="button" onClick={() => applyManualDiscount(Number(customDiscount || 0))}>Apply</button>
                  <button type="button" onClick={() => { setDiscount(0); setDiscountReason("None"); setCustomDiscount(""); }}>Clear</button>
                </div>
                <select value={discountReason} onChange={(event) => setDiscountReason(event.target.value as DiscountReason)}>
                  <option value="None">Select reason</option>
                  <option value="Loyalty Reward">Loyalty Reward</option>
                  <option value="Promo">Promo</option>
                  <option value="Senior/PWD">Senior/PWD</option>
                  <option value="Manager Adjustment">Manager Adjustment</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </details>
            <div className="grand-total"><span>TOTAL</span><strong>{money(total)}</strong></div>
          </div>
        </section>

        <aside className="checkout-panel">
          <div className="checkout-card customer-box safe421-loyalty-card">
            <h3>CUSTOMER</h3>
            <input
              value={customerQuery}
              onFocus={() => { if (!customerQuery.trim() && !selectedMember) void showMemberDirectory(); }}
              onClick={() => { if (!customerQuery.trim() && !selectedMember && memberResults.length === 0) void showMemberDirectory(); }}
              onChange={(event) => {
                const value = event.target.value;
                setCustomerQuery(value);
                setSelectedMember(null);
                if (!value.trim()) void showMemberDirectory();
              }}
              placeholder="⌕ Click to view clients or type name/mobile/SYP ID..."
            />
            {memberSearching && <small className="member-search-status">Loading members…</small>}
            {!memberSearching && memberSearchError && <div className="member-search-error"><b>Member loading failed</b><span>{memberSearchError}</span><button type="button" onClick={() => void showMemberDirectory()}>Retry</button></div>}
            {!selectedMember && memberResults.length > 0 && <div className="member-directory-label"><span>{customerQuery.trim() ? "SEARCH RESULTS" : "MEMBER DIRECTORY"}</span><b>{memberResults.length} shown</b></div>}
            {!selectedMember && memberResults.length > 0 && <div className="member-search-results">{memberResults.map((member) => <button type="button" key={member.id} onClick={() => { setSelectedMember(member); setRedeemFreeDrink(false); setCustomerQuery(member.name); setDeliveryMobile(member.mobile || ""); setMemberResults([]); }}><span><strong>{member.name}</strong><small>{member.member_code} · {member.mobile}</small></span><b>{member.stamps}/10</b></button>)}</div>}
            {selectedMember ? <>
              <div className="customer-preview"><div className="avatar small">{selectedMember.name.split(" ").filter(Boolean).slice(0,2).map((part) => part[0]).join("").toUpperCase()}</div><div><strong>{selectedMember.name}</strong><span>{selectedMember.member_code}</span></div><b>{selectedMember.stamps} / 10</b></div>
              <div className="stamps">{Array.from({ length: 10 }).map((_, index) => <i key={index} className={index < selectedMember.stamps ? "filled" : ""}>★</i>)}</div>
              <div className="customer-meta"><span><b>{selectedMember.total_visits}</b> Visits</span><span><b>{selectedMember.favorite_drink || "Not set"}</b> Favorite</span><span><b>{selectedMember.birthday ? new Date(`${selectedMember.birthday}T00:00:00`).toLocaleDateString("en-PH", { month: "short", day: "numeric" }) : "—"}</b> Birthday</span></div>
              <button type="button" className="clear-member" onClick={() => { setSelectedMember(null); setRedeemFreeDrink(false); setCustomerQuery(""); if (orderType !== "DELIVERY") setDeliveryMobile(""); }}>Remove member</button>
            </> : <div className="customer-empty">Search and select a member to add loyalty automatically.</div>}
          </div>

          <div className={`checkout-card delivery-order-card ${orderType === "DELIVERY" ? "active" : ""}`}>
            <div className="delivery-order-heading">
              <div>
                <h3>ORDER TYPE</h3>
                <small>For chat / page orders, use Delivery.</small>
              </div>
              {orderType === "DELIVERY" && <b>🛵 DELIVERY</b>}
            </div>
            <div className="delivery-type-buttons">
              <button type="button" className={orderType === "WALK-IN" ? "active" : ""} onClick={() => { setOrderType("WALK-IN"); setCash((value) => Math.max(value - deliveryFee, 0)); }}>🏪 WALK-IN</button>
              <button type="button" className={orderType === "DELIVERY" ? "active" : ""} onClick={() => { setOrderType("DELIVERY"); if (selectedMember?.mobile) setDeliveryMobile(selectedMember.mobile); }}>🛵 DELIVERY</button>
            </div>
            {orderType === "DELIVERY" && (
              <div className="delivery-fields">
                <label>
                  <span>Customer Name</span>
                  <input value={customerQuery} onChange={(event) => { setCustomerQuery(event.target.value); setSelectedMember(null); }} placeholder="Customer name from Messenger / page" />
                </label>
                <label>
                  <span>Mobile Number <small className="delivery-optional-label">OPTIONAL</small></span>
                  <input value={deliveryMobile} onChange={(event) => setDeliveryMobile(event.target.value.replace(/[^0-9]/g, "").slice(0, 11))} inputMode="numeric" placeholder="Leave blank — default number will be used" />
                </label>
                <label className="delivery-wide">
                  <span>Complete Delivery Address <small className="delivery-required-label">REQUIRED</small></span>
                  <textarea value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} rows={2} placeholder="House no., street, barangay, municipality" />
                </label>
                <label>
                  <span>Landmark</span>
                  <input value={deliveryLandmark} onChange={(event) => setDeliveryLandmark(event.target.value)} placeholder="Nearest landmark" />
                </label>
                <label>
                  <span>Delivery Fee</span>
                  <input value={deliveryFee} onChange={(event) => setDeliveryFee(Math.max(0, Number(event.target.value.replace(/[^0-9.]/g, "")) || 0))} inputMode="decimal" />
                </label>
              </div>
            )}
          </div>

          <div className="checkout-card safe421-payment-card">
            <h3>PAYMENT METHOD</h3>
            <div className="payment-tabs">{(["Cash", "GCash", "Maya"] as const).map((method) => <button key={method} className={payment === method ? "active" : ""} onClick={() => { setPayment(method); if (method !== "Cash") setCash(total); }}>{method}</button>)}</div>
          </div>

          <div className="checkout-card calculator-card safe421-calculator-card">
            <div className="calculator-title">
              <h3>CASH CALCULATOR</h3>
              <span>Touchscreen keypad</span>
            </div>

            <label>Cash Received</label>
            <div className="cash-display safe421-cash-display">{money(cash)}</div>

            <div className="safe421-keypad">
              {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((digit) => (
                <button
                  type="button"
                  key={digit}
                  onClick={() => appendCashDigit(digit)}
                  disabled={payment !== "Cash"}
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                className="safe421-backspace"
                onClick={removeCashDigit}
                disabled={payment !== "Cash"}
              >
                ⌫
              </button>
              <button
                type="button"
                onClick={() => appendCashDigit(0)}
                disabled={payment !== "Cash"}
              >
                0
              </button>
              <button
                type="button"
                onClick={appendCashDoubleZero}
                disabled={payment !== "Cash"}
              >
                00
              </button>
            </div>

            <div className="cash-buttons cash-buttons-large safe421-quick-cash">
              {[20, 50, 100, 200, 500, 1000].map((amount) => (
                <button
                  type="button"
                  key={amount}
                  onClick={() => setCash((value) => value + amount)}
                  disabled={payment !== "Cash"}
                >
                  ₱{amount}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCash((value) => value + 10)}
                disabled={payment !== "Cash"}
              >
                +₱10
              </button>
              <button
                type="button"
                onClick={() => setCash((value) => value + 5)}
                disabled={payment !== "Cash"}
              >
                +₱5
              </button>
            </div>

            <div className="safe421-actions">
              <button
                type="button"
                onClick={() => setCash(total)}
                className="exact"
                disabled={payment !== "Cash"}
              >
                EXACT
              </button>
              <button
                type="button"
                onClick={() => setCash(0)}
                className="danger"
                disabled={payment !== "Cash"}
              >
                CLEAR
              </button>
            </div>

            <div className="change-row safe421-change-row">
              <span>Change</span>
              <strong>{money(change)}</strong>
            </div>

            <h3 className="suggested-title">SUGGESTED AMOUNTS</h3>
            <div className="suggested-grid safe421-suggested-grid">
              {suggestedAmounts(total).map((amount, index) => (
                <button
                  type="button"
                  key={`${amount}-${index}`}
                  onClick={() => setCash(amount)}
                  disabled={payment !== "Cash"}
                >
                  <strong>{money(amount)}</strong>
                  <span>
                    {amount === total
                      ? "No change"
                      : `Change: ${money(amount - total)}`}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="checkout-card switches">
            <label><input type="checkbox" checked={addStamp} disabled={redeemFreeDrink} onChange={(event) => setAddStamp(event.target.checked)} /> Add loyalty stamp</label>
            <small>No stamp for Soda or ADDS-only orders.</small>
            {selectedMember && selectedMember.stamps >= 10 && (
              <label className="free-drink-switch"><input type="checkbox" checked={redeemFreeDrink} disabled={!eligibleRewardLine} onChange={(event) => { setRedeemFreeDrink(event.target.checked); if (event.target.checked) setAddStamp(false); }} /> Redeem FREE 16oz DRINK (10 stamps)</label>
            )}
            {selectedMember && selectedMember.stamps >= 10 && !eligibleRewardLine && <small className="reward-discount-note">Add an eligible 16oz Coffee, Matcha, Milky, or Signature drink to redeem.</small>}
            {redeemFreeDrink && <small className="reward-discount-note">Free 16oz drink discount: {money(loyaltyRewardDiscount)}</small>}
            <label><input type="checkbox" checked={autoPrint} onChange={(event) => setAutoPrint(event.target.checked)} /> Auto-print 1st + 2nd sticker previews, then receipt</label>
            <div className="receipt-style-field">
              <span>Sticker size (mm)</span>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <label style={{ display: "flex", gap: 4, alignItems: "center" }}>W <input aria-label="Sticker width in millimeters" type="number" min="40" max="100" step="1" value={stickerWidth} onChange={(event) => setStickerWidth(Math.min(100, Math.max(40, Number(event.target.value) || 40)))} style={{ width: 68 }} /> mm</label>
                <label style={{ display: "flex", gap: 4, alignItems: "center" }}>H <input aria-label="Sticker height in millimeters" type="number" min="30" max="80" step="1" value={stickerHeight} onChange={(event) => setStickerHeight(Math.min(80, Math.max(30, Number(event.target.value) || 30)))} style={{ width: 68 }} /> mm</label>
                <button type="button" onClick={() => { setStickerWidth(50); setStickerHeight(40); }}>50 × 40</button>
              </div>
              <small>Saved automatically on this device. Applies to new stickers and print layout.</small>
            </div>
            <label className="receipt-style-field">
              <span>Receipt style</span>
              <select value={receiptStyle} onChange={(event) => setReceiptStyle(event.target.value as ReceiptStyle)}>
                <option value="eco">Eco · compact + QR</option>
                <option value="classic">Classic · loyalty details</option>
                <option value="premium">Premium · seasonal + full details</option>
              </select>
            </label>
            <small>QR to KaSYP registration is always printed in every style.</small>
          </div>

          <section className="mobile-pdf-tool">
            <div className="mobile-pdf-copy">
              <strong>PRINT A PDF ON IPHONE</strong>
              <small>Select a PDF from Files, then open it in Safari to use Share → Print / AirPrint.</small>
            </div>
            <input
              ref={pdfFileInputRef}
              className="mobile-pdf-input"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
                  setNotice("PDF files only. Please select a .pdf file.");
                  event.target.value = "";
                  return;
                }
                if (selectedPdfUrlRef.current) URL.revokeObjectURL(selectedPdfUrlRef.current);
                const url = URL.createObjectURL(file);
                selectedPdfUrlRef.current = url;
                setSelectedPdfUrl(url);
                setSelectedPdfName(file.name);
                setNotice("PDF ready. Tap Open PDF, then Share → Print on your iPhone.");
              }}
            />
            <button type="button" className="pdf-select-button" onClick={() => pdfFileInputRef.current?.click()}>
              {selectedPdfName ? "CHANGE PDF FILE" : "SELECT PDF FILE"}
            </button>
            {selectedPdfName && (
              <div className="selected-pdf-row">
                <span title={selectedPdfName}>📄 {selectedPdfName}</span>
                <a href={selectedPdfUrl} target="_blank" rel="noopener noreferrer">OPEN PDF / PRINT</a>
              </div>
            )}
          </section>
          <button
            className="reprint-button"
            disabled={!lastStickerHtml || savingSale}
            onClick={() => {
              const printed = openReceiptWindow(lastStickerHtml);
              if (!printed) setNotice("Sticker popup was blocked by the browser");
            }}
          >
            ↻ REPRINT LAST STICKER
          </button>
          <input
            ref={secondPrintInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            style={{ display: "none" }}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (!file.type.startsWith("image/")) { setNotice("Image file lang ang puwedeng i-upload."); return; }
              if (file.size > 12 * 1024 * 1024) { setNotice("Maximum 12 MB ang image file."); event.target.value = ""; return; }
              const reader = new FileReader();
              reader.onload = () => { setSecondPrintImage(String(reader.result || "")); setSecondPrintFileName(file.name); setNotice("Cup design ready. I-print gamit ang 2nd Print."); };
              reader.onerror = () => setNotice("Hindi mabasa ang image. Subukan ang PNG o JPG.");
              reader.readAsDataURL(file);
            }}
          />
          <button type="button" className="reprint-button" disabled={savingSale} onClick={() => secondPrintInputRef.current?.click()}>
            {secondPrintFileName ? "CHANGE 2ND PRINT DESIGN" : "2ND PRINT · UPLOAD CUP DESIGN"}
          </button>
          {secondPrintImage && (
            <>
              <div className="small" style={{ marginTop: 6, overflowWrap: "anywhere" }}>Design: {secondPrintFileName} · 50 × 70 mm Portrait</div>
              <button type="button" className="reprint-button" disabled={savingSale} onClick={() => {
                void printStickerDirectQz(buildUploadedCupStickerHtml(secondPrintImage, 50, 70), "SYP Cup Design 2nd Print", 50, 70)
                  .then(() => setNotice("2nd Print sent to TP870 S · 50 × 70 mm Portrait."))
                  .catch(error => setNotice("2nd Print failed: " + String(error?.message || error)));
              }}>PRINT 2ND DESIGN</button>
            </>
          )}
          <button
            className="reprint-button"
            disabled={!lastReceiptHtml || savingSale}
            onClick={() => {
              void printReceiptDirectQz(lastReceiptHtml, "SYP Receipt Reprint").then(() => {
                setNotice("Receipt sent directly to EPSON TM-T88IV Receipt.");
              }).catch(error => {
                const printed = openReceiptWindow(lastReceiptHtml);
                setNotice(printed
                  ? "Direct print unavailable; opened browser print fallback. " + String(error?.message || error)
                  : "Receipt popup was blocked. " + String(error?.message || error));
              });
            }}
          >
            ↻ REPRINT LAST RECEIPT
          </button>
          <button
            className="checkout-button"
            disabled={!checkoutReady || savingSale}
            onClick={completeSale}
          >
            <span className="lock">▣</span>
            <span>
              {savingSale ? "SAVING..." : "CHECKOUT"}
              <small>{savingSale ? "Supabase" : "F5 / ENTER"}</small>
            </span>
          </button>
        </aside>
      </section>

      {customDrinkOpen && (
        <div className="customizer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCustomDrinkOpen(false); }}>
          <section className="customizer-modal" role="dialog" aria-modal="true" aria-label="Add customized drink">
            <header className="customizer-header">
              <div className="customizer-product">
                <div style={{ width: 54, height: 54, display: "grid", placeItems: "center", borderRadius: 12, background: "#171717", color: "#fff", fontSize: 26 }}>＋</div>
                <div><span>MANUAL POS ITEM</span><h2>Customized Drink</h2><p>Para sa drinks na wala sa menu</p></div>
              </div>
              <button className="modal-close" onClick={() => setCustomDrinkOpen(false)} aria-label="Close">×</button>
            </header>
            <div className="customizer-body" style={{ display: "grid", gap: 14 }}>
              <label style={{ display: "grid", gap: 6 }}>Drink name
                <input autoFocus value={customDrinkName} onChange={(event) => setCustomDrinkName(event.target.value)} placeholder="Hal. Brown Sugar Latte" />
              </label>
              <label style={{ display: "grid", gap: 6 }}>Size
                <input value={customDrinkSize} onChange={(event) => setCustomDrinkSize(event.target.value)} placeholder="Hal. 16oz, 22oz, Large" />
              </label>
              <label style={{ display: "grid", gap: 6 }}>Price (₱)
                <input type="number" min="0" step="0.01" value={customDrinkPrice} onChange={(event) => setCustomDrinkPrice(event.target.value)} placeholder="Ilagay ang presyo" />
              </label>
              <p style={{ margin: 0, fontSize: 12, opacity: .7 }}>One-time POS item lang ito. Hindi nito idaragdag o babaguhin ang public menu.</p>
            </div>
            <footer className="customizer-footer">
              <div><span>Item price</span><strong>{customDrinkPrice.trim() && Number.isFinite(Number(customDrinkPrice)) ? money(Number(customDrinkPrice)) : "₱0"}</strong></div>
              <button type="button" onClick={addCustomDrinkToCart}><span>ADD TO CART</span></button>
            </footer>
          </section>
        </div>
      )}

      {selectedProduct && (
        <div className="customizer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeCustomizer(); }}>
          <section className="customizer-modal" role="dialog" aria-modal="true" aria-label={`Customize ${selectedProduct.name}`}>
            <header className="customizer-header">
              <div className="customizer-product">
                <img src={selectedProduct.image} alt={selectedProduct.name} />
                <div><span>CUSTOMIZE ORDER</span><h2>{selectedProduct.name}</h2><p>{selectedProduct.size} · Base {money(selectedProduct.price)}</p></div>
              </div>
              <button className="modal-close" onClick={closeCustomizer} aria-label="Close">×</button>
            </header>

            <div className="customizer-body">
              {selectedVariants.length > 1 && (
                <OptionSection title="Size" subtitle="Choose one size">
                  <div className="choice-grid two">
                    {selectedVariants.map((variant) => (
                      <ChoiceButton
                        key={variant.id}
                        active={selectedProduct.id === variant.id}
                        onClick={() => setSelectedProduct(variant)}
                        label={`${variant.size} · ${money(variant.price)}`}
                      />
                    ))}
                  </div>
                </OptionSection>
              )}

              {selectedProduct.category !== "Fries" && selectedProduct.category !== "Waffle" && selectedProduct.category !== "Soda" && (
                <OptionSection title="Temperature" subtitle="Serving style">
                  <div className="choice-grid two">
                    {(selectedProduct.name.startsWith("Hot ") ? (["Hot"] as const) : (["Iced"] as const)).map((value) => (
                      <ChoiceButton
                        key={value}
                        active
                        onClick={() => setTemperature(value)}
                        icon={value === "Iced" ? "❄" : "♨"}
                        label={value}
                      />
                    ))}
                  </div>
                </OptionSection>
              )}

              {selectedProduct.category === "Fries" ? (
                <OptionSection title="Flavor" subtitle="Choose one flavor">
                  <div className="choice-grid four">{["Cheese", "BBQ", "Chili BBQ", "Sour Cream"].map((value) => <ChoiceButton key={value} active={flavor === value} onClick={() => setFlavor(value)} label={value} />)}</div>
                </OptionSection>
              ) : selectedProduct.category !== "Soda" && (
                <>
                  <OptionSection title="Sugar Level" subtitle="Adjust sweetness">
                    <div className="choice-grid five">{(["0%", "25%", "50%", "75%", "100%"] as const).map((value) => <ChoiceButton key={value} active={sugar === value} onClick={() => setSugar(value)} label={value} />)}</div>
                  </OptionSection>
                  {temperature === "Iced" && <OptionSection title="Ice Level" subtitle="Select preferred ice">
                    <div className="choice-grid four">{(["No Ice", "Less Ice", "Normal Ice", "Extra Ice"] as const).map((value) => <ChoiceButton key={value} active={ice === value} onClick={() => setIce(value)} label={value} />)}</div>
                  </OptionSection>}
                </>
              )}

              {(selectedProduct.category === "Coffee" || selectedProduct.category === "Signature") && (
                <OptionSection title="Espresso Shots" subtitle="Included in the drink">
                  <div className="shot-stepper"><button onClick={() => setEspressoShots((value) => Math.max(0, value - 1))}>−</button><div><strong>{espressoShots}</strong><span>shots</span></div><button onClick={() => setEspressoShots((value) => Math.min(6, value + 1))}>+</button></div>
                </OptionSection>
              )}

              <OptionSection title="Add-ons" subtitle="Optional upgrades">
                <div className="addon-grid">{addonsFor(selectedProduct.category).map((addon) => {
                  const active = selectedAddons.some((item) => item.id === addon.id);
                  return <button key={addon.id} className={active ? "active" : ""} onClick={() => toggleAddon(addon)}><span className="addon-check">{active ? "✓" : "+"}</span><div><strong>{addon.name}</strong><small>{money(addon.price)}</small></div></button>;
                })}</div>
              </OptionSection>

              <OptionSection title="Special Notes" subtitle="Optional instructions for the barista">
                <textarea value={customNotes} onChange={(event) => setCustomNotes(event.target.value)} maxLength={100} placeholder="Example: separate syrup, no toppings..." />
                <div className="note-count">{customNotes.length}/100</div>
              </OptionSection>
            </div>

            <footer className="customizer-footer">
              <div><span>Item total</span><strong>{money(customizationPrice)}</strong></div>
              <button onClick={addCustomizedProduct}><span>ADD TO CART</span><small>Enter</small></button>
            </footer>
          </section>
        </div>
      )}

      <footer className="footer-bar">
        <div className="version-card"><strong>SYP ON CAFÉ POS</strong><span>v3.0 Smart Customization</span></div>
        <div className="system-status"><span className="online-dot" /> Online <i /> Kitchen Connected <i /> Printer Ready <i /> Database Connected</div><div className="shortcuts"><kbd>F1</kbd> Coffee <kbd>F2</kbd> Matcha <kbd>F3</kbd> Milky <kbd>F4</kbd> Soda <kbd>ESC</kbd> Clear</div>
        <div className="live-orders-actions">
          <button className={`sound-toggle ${onlineSoundEnabled ? "active" : ""}`} onClick={toggleOnlineSound} title="Repeat notification sound until acknowledged">{onlineSoundEnabled ? "🔔 Sound On" : "🔕 Sound Off"}</button>
          <button className="online-orders" type="button" onClick={() => { acknowledgeOnlineOrder(); setLiveOrdersOpen(true); }}>▣ Live Orders <b>{pendingOnlineOrders}</b></button>
        </div>
      </footer>
    </main>
  );
}

function OptionSection({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return <section className="option-section"><div className="option-title"><h3>{title}</h3><span>{subtitle}</span></div>{children}</section>;
}

function ChoiceButton({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon?: string }) {
  return <button type="button" className={`choice-button ${active ? "active" : ""}`} onClick={onClick}>{icon && <span>{icon}</span>}<strong>{label}</strong>{active && <i>✓</i>}</button>;
}

function addonsFor(category: Product["category"]): AddOn[] {
  const shared: AddOn[] = [
    { id: "extra-shot", name: "Extra Shot", price: 20 },
    { id: "caramel", name: "Caramel Sauce", price: 15 },
    { id: "white-choco", name: "White Choco", price: 15 },
  ];
  if (category === "Coffee" || category === "Signature") return [...shared, { id: "oat-milk", name: "Oat Milk", price: 25 }];
  if (category === "Matcha") return [{ id: "matcha-shot", name: "Extra Matcha", price: 25 }, { id: "biscoff", name: "Biscoff Sauce", price: 20 }, { id: "oat-milk", name: "Oat Milk", price: 25 }];
  if (category === "Milky") return [{ id: "oreo", name: "Oreo Toppings", price: 15 }, { id: "milo", name: "Milo Toppings", price: 15 }, { id: "caramel", name: "Caramel Sauce", price: 15 }];
  if (category === "Soda") return [{ id: "nata", name: "Nata", price: 15 }, { id: "pearls", name: "Pearls", price: 15 }];
  if (category === "Fries") return [{ id: "extra-flavor", name: "Extra Flavor", price: 10 }, { id: "dip", name: "Cheese Dip", price: 15 }];
  return [];
}

function Stat({ label, value, trend }: { label: string; value: string; trend?: string }) {
  return <div className="stat"><span>{label}</span><div><strong>{value}</strong>{trend && <em>{trend}</em>}</div></div>;
}

function categoryIcon(name: Category) {
  return ({ All: "▦", Coffee: "☕", Matcha: "🍃", Soda: "🥤", Milky: "🥛", Fries: "🍟", Waffle: "🧇", Signature: "★", ADDS: "+" } as Record<Category, string>)[name];
}

function countCategory(name: Category, products: Product[]) {
  const matching = name === "All"
    ? products
    : products.filter((product) => product.category === name);

  return new Set(
    matching.map((product) => `${product.category}::${product.name}`),
  ).size;
}

function getBusinessShiftRange(date: Date) {
  const start = new Date(date);
  const hour = date.getHours();

  if (hour < 4) {
    start.setDate(start.getDate() - 1);
  }
  start.setHours(17, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  end.setHours(4, 0, 0, 0);

  return { start, end };
}

function suggestedAmounts(total: number) {
  if (!total) return [0, 0, 0];
  const choices = [total, Math.ceil(total / 50) * 50, Math.ceil(total / 100) * 100, 500, 1000].filter((value) => value >= total);
  return Array.from(new Set(choices)).slice(0, 3);
}


type ReceiptPayload = {
  receiptNo: string;
  completedAt: Date;
  cart: CartItem[];
  subtotal: number;
  discount: number;
  discountReason: string;
  total: number;
  payment: Payment;
  cash: number;
  change: number;
  customerQuery: string;
  cashierName: string;
  addStamp: boolean;
  orderNote: string;
  receiptStyle: ReceiptStyle;
  quote: { id: number; text: string; category: string };
  seasonalTheme: { key: string; title: string; message: string } | null;
  qrTarget: string;
  member: CloudMember | null;
  stampWasAdded: boolean;
  rewardWasClaimed: boolean;
  rewardDiscount: number;
  orderType: "WALK-IN" | "DELIVERY";
  deliveryMobile: string;
  deliveryAddress: string;
  deliveryLandmark: string;
  deliveryFee: number;
};

function createReceiptNumber(date: Date) {
  const stamp = [
    String(date.getFullYear()).slice(-2),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("");
  const sequence = String((date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds()) % 10000).padStart(4, "0");
  return `SYP-${stamp}-${sequence}`;
}

function escapeReceiptText(value: string) {
  return value.replace(/[&<>'"]/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;",
  }[char] || char));
}

function buildStickerHtml(payload: {
  receiptNo: string;
  queueNo: string;
  completedAt: Date;
  cart: CartItem[];
  customerName: string;
  orderNote: string;
  quote: { id: number; text: string; category: string };
  stickerWidth: number;
  stickerHeight: number;
}) {
  const { receiptNo, queueNo, completedAt, cart, customerName, orderNote, quote, stickerWidth, stickerHeight } = payload;
  const dateText = completedAt.toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const totalStickerCount = cart.reduce((sum, item) => sum + Math.max(1, item.qty), 0);
  let stickerSequence = 0;
  const labels = cart.flatMap((item) => Array.from({ length: Math.max(1, item.qty) }, () => {
    stickerSequence += 1;
    const stickerSuffix = String(stickerSequence).padStart(2, "0");
    const stickerQueueNo = `${queueNo}-${stickerSuffix}`;
    const stickerReceiptNo = `${receiptNo}-${stickerSuffix}`;
    const stickerQuote = chooseReceiptQuote(completedAt);
    const details = item.category === "Fries"
      ? [item.size, item.customization.flavor, ...item.customization.addons.map((addon) => addon.name)].filter(Boolean)
      : [
          item.size,
          item.customization.temperature,
          `${item.customization.sugar} sugar`,
          item.customization.ice,
          item.customization.espressoShots > 2 ? `${item.customization.espressoShots} shots` : "",
          ...item.customization.addons.map((addon) => addon.name),
        ].filter(Boolean);
    const drinkNameLength = item.name.trim().length;
    const stickerTextWidthPt = Math.max(1, (stickerWidth - 4) * 72 / 25.4);
    const oneLineAtBaseSize = drinkNameLength * 0.56 * 13 <= stickerTextWidthPt;
    const drinkNameFontSize = oneLineAtBaseSize
      ? 13
      : Math.max(7, Math.min(9.5, (stickerTextWidthPt * 2) / (Math.max(1, drinkNameLength) * 0.56)));
    const sharedQuote = escapeReceiptText(quote.text);
    const regularSticker = `<article class="sticker">
      <header><strong>SYP ON CAFÉ</strong><span>ORDER ${escapeReceiptText(stickerQueueNo)}</span></header>
      <section class="customer-row"><section class="customer"><small>MADE FOR</small><b>${escapeReceiptText(customerName || "OUR KA-SYP")}</b></section><img class="sticker-qr" src="${STICKER_QR_DATA_URL}" alt="SYP social QR code"></section>
      <main><small>YOUR DRINK</small><h1 style="font-size:${drinkNameFontSize}pt">${escapeReceiptText(item.name)}</h1></main>
      <section class="details">${details.map((detail) => `<span>${escapeReceiptText(String(detail))}</span>`).join("")}</section>
      ${item.customization.notes || orderNote ? `<section class="notes">${escapeReceiptText([item.customization.notes, orderNote].filter(Boolean).join(" · "))}</section>` : ""}
      <section class="sticker-quote">“${sharedQuote}”</section>
      <footer><span>${escapeReceiptText(stickerReceiptNo)} · ${dateText}</span><b>${stickerSuffix}/${String(totalStickerCount).padStart(2, "0")}</b></footer>
    </article>`;
    return regularSticker;
  })).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SYP Sticker ${escapeReceiptText(queueNo)}</title>
  <style>
    @page{size:${stickerWidth}mm ${stickerHeight}mm;margin:0}
    *{box-sizing:border-box}
    html,body{margin:0;padding:0;width:${stickerWidth}mm;background:#fff;color:#000;font-family:Arial,Helvetica,sans-serif}
    .sticker{width:${stickerWidth}mm;height:${stickerHeight}mm;overflow:hidden;padding:1.5mm 2mm 1.2mm;display:flex;flex-direction:column;border:0;page-break-after:always;break-after:page}
    .sticker:last-of-type{page-break-after:auto;break-after:auto}
    @media print{
      @page{size:${stickerWidth}mm ${stickerHeight}mm;margin:0}
      html,body{width:${stickerWidth}mm!important;margin:0!important;padding:0!important}
      body{display:block!important;background:#fff!important}
      .sticker{width:${stickerWidth}mm!important;height:${stickerHeight}mm!important;margin:0!important;box-shadow:none!important;transform:none!important;page-break-after:always;break-after:page}
      .sticker:last-of-type{page-break-after:auto;break-after:auto}
    }
    header{display:flex;align-items:center;justify-content:space-between;border-bottom:.3mm solid #111;padding-bottom:.7mm}
    header strong{font-size:10pt;font-weight:950;letter-spacing:.03em}
    header span{font-size:6pt;font-weight:900}
    .customer-row{display:flex;align-items:center;justify-content:space-between;gap:1.5mm;padding-top:.4mm;min-height:23.5mm;max-height:23.5mm;flex:0 0 23.5mm}.customer{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:.4mm;min-width:0;flex:1}.sticker-qr{width:23mm;height:23mm;object-fit:contain;image-rendering:pixelated;flex:none}
    .customer small,.sticker main small{font-size:4.5pt;font-weight:900;letter-spacing:.04em;line-height:1}
    .customer b{font-size:6pt;font-weight:900;line-height:1.05;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .sticker main{flex:0 0 9mm;height:9mm;min-height:9mm;display:flex;flex-direction:column;justify-content:center;padding:.2mm 0;overflow:hidden}.sticker main small{flex:none;line-height:1}
    .sticker h1{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;flex:none;line-height:.95;font-weight:950;letter-spacing:-.035em;text-transform:uppercase;margin:.4mm 0 0;white-space:normal;overflow:hidden;overflow-wrap:anywhere;word-break:normal;text-overflow:clip;max-width:100%;max-height:7mm}
    .details{display:flex;flex-wrap:wrap;gap:.7mm 1.5mm;border-top:0;padding-top:.3mm;font-size:7pt;font-weight:900}
    .details span{white-space:nowrap}
    .notes{font-size:6pt;font-weight:800;margin-top:.5mm;overflow:hidden;max-height:4mm}.sticker-quote{font-size:5.2pt;line-height:1.05;font-style:italic;text-align:center;margin-top:.5mm;max-height:3mm;overflow:hidden}
    footer{display:flex;justify-content:space-between;gap:1mm;border-top:.2mm dashed #555;padding-top:.6mm;margin-top:auto;font-size:5pt;font-weight:700}
    @media screen{body{background:#eee;padding:8px}.sticker{background:#fff;margin:0 auto 8px;box-shadow:0 2px 10px #0002}}
  </style></head><body>${labels}<script>window.addEventListener("afterprint",()=>{if(window.opener)window.opener.postMessage({type:"SYP_STICKER_PRINT_FINISHED"},window.location.origin)},{once:true});window.onload=()=>setTimeout(()=>window.print(),250)<\/script></body></html>`;
}

function buildReceiptHtml(payload: ReceiptPayload) {
  const {
    receiptNo, completedAt, cart, subtotal, discount, discountReason, total, payment, cash, change,
    customerQuery, cashierName, addStamp, orderNote, receiptStyle, quote, seasonalTheme, member, stampWasAdded, rewardWasClaimed, rewardDiscount,
    orderType, deliveryMobile, deliveryAddress, deliveryLandmark, deliveryFee,
  } = payload;
  const isEco = receiptStyle === "eco";
  const isPremium = receiptStyle === "premium";
  const dateText = completedAt.toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const itemRows = cart.map((item) => {
    const customization = item.category === "Fries"
      ? item.customization.flavor
      : [item.size, item.customization.temperature, item.customization.sugar !== "100%" ? `${item.customization.sugar} sugar` : "", item.customization.ice !== "Normal Ice" ? item.customization.ice : ""].filter(Boolean).join(" · ");
    const addons = item.customization.addons.length ? `+ ${item.customization.addons.map((addon) => addon.name).join(", ")}` : "";
    const note = item.customization.notes ? `Note: ${item.customization.notes}` : "";
    return `<div class="item-row"><div class="item-copy"><strong>${item.qty}x ${escapeReceiptText(item.name)}</strong>${!isEco && customization ? `<small>${escapeReceiptText(customization)}</small>` : ""}${!isEco && addons ? `<small>${escapeReceiptText(addons)}</small>` : ""}${!isEco && note ? `<small>${escapeReceiptText(note)}</small>` : ""}</div><strong>${money(item.unitPrice * item.qty)}</strong></div>`;
  }).join("");

  const customerSection = member
    ? `<div class="compact-line"><span>Member</span><strong>${escapeReceiptText(member.name)} · ${escapeReceiptText(member.member_code)}</strong></div>`
    : customerQuery.trim() && !isEco
      ? `<div class="compact-line"><span>Customer</span><strong>${escapeReceiptText(customerQuery.trim())}</strong></div>`
      : "";
  const deliverySection = orderType === "DELIVERY"
    ? `<section class="delivery-box"><strong>🛵 DELIVERY ORDER</strong><div><span>Customer</span><b>${escapeReceiptText(customerQuery.trim() || member?.name || "Delivery Customer")}</b></div><div><span>Mobile</span><b>${escapeReceiptText(deliveryMobile)}</b></div><div><span>Address</span><b>${escapeReceiptText(deliveryAddress)}</b></div>${deliveryLandmark ? `<div><span>Landmark</span><b>${escapeReceiptText(deliveryLandmark)}</b></div>` : ""}</section>`
    : "";
  const loyaltySection = member
    ? `<section class="loyalty"><strong>KaSYP Loyalty</strong><span>${rewardWasClaimed ? `✓ FREE DRINK CLAIMED · -${money(rewardDiscount)}` : stampWasAdded ? "✓ +1 STAMP ADDED" : "Member purchase recorded"}</span><b>${Number(member.stamps || 0)} / 10 STAMPS</b><small>${Number(member.stamps || 0) >= 10 ? "FREE DRINK READY — show this receipt at the counter." : `${Math.max(0, 10 - Number(member.stamps || 0))} stamp(s) before your free drink.`}</small></section>`
    : `<section class="loyalty"><strong>Join KaSYP Rewards</strong><span>No member account selected</span><small>Scan below to create your free account and start collecting stamps.</small></section>`;
  const seasonalSection = seasonalTheme && isPremium ? `<section class="seasonal"><strong>${escapeReceiptText(seasonalTheme.title)}</strong><span>${escapeReceiptText(seasonalTheme.message)}</span></section>` : "";
  const orderNoteSection = orderNote.trim() && !isEco ? `<section class="order-note"><strong>Order note:</strong> ${escapeReceiptText(orderNote.trim())}</section>` : "";

  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${receiptNo}</title>
<style>
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; }
  body { width: 80mm; font-family: Arial, Helvetica, sans-serif; font-size: 11.5px; line-height: 1.25; }
  .receipt { width: 72mm; margin: 0 auto; padding: 2mm 1mm 1mm; }
  .center { text-align: center; }
  .brand { font-size: 20px; font-weight: 900; letter-spacing: .7px; margin: 0; }
  .tagline { font-size: 10px; letter-spacing: 1.1px; margin-top: 1px; }
  .address { font-size: 9.5px; margin-top: 3px; }
  .rule { border-top: 1px dashed #000; margin: 6px 0; }
  .meta { display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; font-size: 10px; }
  .meta strong { text-align: right; }
  .compact-line, .item-row, .total-row { display: flex; justify-content: space-between; gap: 8px; align-items: flex-start; }
  .compact-line { margin-top: 2px; }
  .item-row { margin: 4px 0; }
  .item-copy { min-width: 0; flex: 1; }
  .item-copy strong, .item-copy small { display: block; }
  .item-copy small { font-size: 9px; margin-top: 1px; }
  .summary { margin-top: 4px; }
  .total-row { margin: 2px 0; }
  .total-row.grand { font-size: 17px; font-weight: 900; border-top: 1.5px solid #000; border-bottom: 1.5px solid #000; padding: 4px 0; margin: 4px 0; }
  .seasonal { border: 1px solid #000; text-align: center; padding: 5px; margin: 6px 0; }
  .seasonal strong, .seasonal span { display: block; }
  .seasonal strong { letter-spacing: .7px; }
  .loyalty { text-align: center; margin: 6px 0; }
  .loyalty strong, .loyalty span, .loyalty b, .loyalty small { display: block; }
  .loyalty b { font-size: 16px; margin: 3px 0; }
  .order-note { font-size: 9.5px; margin: 5px 0; }
  .delivery-box { border: 1.5px solid #000; padding: 6px; margin: 7px 0; font-size: 9.5px; }
  .delivery-box > strong { display: block; text-align: center; font-size: 12px; margin-bottom: 4px; }
  .delivery-box > div { display: flex; justify-content: space-between; gap: 8px; margin: 2px 0; align-items: flex-start; }
  .delivery-box span { color: #444; flex: 0 0 23mm; }
  .delivery-box b { text-align: right; flex: 1; word-break: break-word; }
  .qr-wrap { text-align: center; margin-top: 5px; page-break-inside: avoid; }
  .qr-wrap img { width: 38mm; height: 38mm; display: block; margin: 2px auto; image-rendering: pixelated; }
  .qr-title { font-size: 13px; font-weight: 900; letter-spacing: .5px; }
  .qr-copy { font-size: 9.5px; }
  .site { font-size: 12px; font-weight: 900; margin-top: 2px; }
  .quote { text-align: center; font-size: 10.5px; font-style: italic; margin: 6px 2px 3px; }
  .quote-id { text-align: center; font-size: 8.5px; }
  .compact-footer { text-align:center;font-size:9px;font-weight:800;margin-top:6px;padding-top:5px;border-top:1px dashed #000; }
  .disclaimer { text-align: center; font-size: 8.5px; font-weight: 900; letter-spacing: .45px; margin-top: 5px; }
  .thanks { text-align: center; font-size: 10px; margin-top: 3px; }
  @media print { body { width: 80mm; } .receipt { break-after: auto; } }
</style></head>
<body><main class="receipt">
  <header class="center">
    <h1 class="brand">SYP ON CAFÉ</h1>
    <div class="tagline">STREET · ICED · BREWED</div>
    <div class="address">Apollo, Orani, Bataan · Open Daily 5PM–4AM</div>
  </header>
  ${seasonalSection}
  <div class="rule"></div>
  <section class="meta">
    <span>Order</span><strong>${receiptNo}</strong>
    <span>Date</span><strong>${escapeReceiptText(dateText)}</strong>
    <span>Cashier</span><strong>${escapeReceiptText(cashierName || "Alex")}</strong>
    <span>Payment</span><strong>${payment}</strong>
  </section>
  ${customerSection}
  ${deliverySection}
  <div class="rule"></div>
  <section>${itemRows}</section>
  ${orderNoteSection}
  <div class="rule"></div>
  <section class="summary">
    ${discount > 0 || !isEco ? `<div class="total-row"><span>Subtotal</span><strong>${money(subtotal)}</strong></div>` : ""}
    ${discount > 0 ? `<div class="total-row"><span>Discount${discountReason && discountReason !== "None" ? ` · ${escapeReceiptText(discountReason)}` : ""}</span><strong>-${money(discount)}</strong></div>` : ""}
    ${orderType === "DELIVERY" ? `<div class="total-row"><span>Delivery Fee</span><strong>${money(deliveryFee)}</strong></div>` : ""}
    <div class="total-row grand"><span>TOTAL</span><strong>${money(total)}</strong></div>
    ${payment === "Cash" ? `<div class="total-row"><span>Cash</span><strong>${money(cash)}</strong></div><div class="total-row"><span>Change</span><strong>${money(change)}</strong></div>` : ""}
  </section>
  ${loyaltySection}
  <div class="rule"></div>
  <div class="compact-footer">syponcafe.shop · Thank you, KaSYP!</div>
  <div class="disclaimer">THIS IS NOT AN OFFICIAL RECEIPT</div>
</main>
<script>
  const qr = document.querySelector('.qr-wrap img');
  let printed = false;
  const printNow = () => {
    if (printed) return;
    printed = true;
    setTimeout(() => { window.print(); }, 300);
  };
  if (qr && !qr.complete) {
    qr.addEventListener('load', printNow, { once: true });
    qr.addEventListener('error', printNow, { once: true });
    setTimeout(printNow, 2500);
  } else {
    printNow();
  }
</script></body></html>`;
}