export interface PaymentCreateInput {
  orderNo: string
  amountCents: number
  currency: string
  subject: string
}

export interface PaymentCreateResult {
  channel: string
  mode: 'manual' | 'gateway'
  instructions: string
}

export interface PaymentProvider {
  readonly channel: string
  createPayment(input: PaymentCreateInput): Promise<PaymentCreateResult>
}

export class ManualPaymentProvider implements PaymentProvider {
  readonly channel = 'manual'

  async createPayment(input: PaymentCreateInput): Promise<PaymentCreateResult> {
    return {
      channel: this.channel,
      mode: 'manual',
      instructions: `订单 ${input.orderNo}（金额 ¥${(input.amountCents / 100).toFixed(2)}）已生成。当前平台仅作收费准备，未接入真实在线扣费；如需开通权益，请联系管理员确认收款后由后台开通。`,
    }
  }
}
