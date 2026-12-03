package messaging

import (
	"context"
	"log/slog"

	"github.com/jackc/pgx/v5"

	"github.com/pdcthanh112/CongThanhApp/backend/app/ecommerce/libs/go/platform/privacy"
	commonv1 "github.com/pdcthanh112/CongThanhApp/backend/app/ecommerce/libs/go/proto/ecommerce/common/v1"
	privacyv1 "github.com/pdcthanh112/CongThanhApp/backend/app/ecommerce/libs/go/proto/ecommerce/privacy/v1"
)

const TopicPrivacyEvents = privacy.Topic

var (
	erasureCompletedType = string((&privacyv1.ErasureCompleted{}).ProtoReflect().Descriptor().FullName())
	exportReadyType      = string((&privacyv1.AccessExportReady{}).ProtoReflect().Descriptor().FullName())
)

type ReplyHandler interface {
	ProcessorReply(ctx context.Context, requestID, processor string, retained bool, reason, objectKey string) error
}

func Handler(h ReplyHandler) func(ctx context.Context, _ pgx.Tx, env *commonv1.EventEnvelope) error {
	return func(ctx context.Context, _ pgx.Tx, env *commonv1.EventEnvelope) error {
		switch env.GetType() {
		case erasureCompletedType:
			ev := &privacyv1.ErasureCompleted{}
			if err := env.GetPayload().UnmarshalTo(ev); err != nil {
				slog.WarnContext(ctx, "bad ErasureCompleted payload", "err", err)
				return nil
			}
			return h.ProcessorReply(ctx, ev.GetRequestId(), ev.GetProcessor(), ev.GetPartiallyRetained(), ev.GetRetentionReason(), "")
		case exportReadyType:
			ev := &privacyv1.AccessExportReady{}
			if err := env.GetPayload().UnmarshalTo(ev); err != nil {
				slog.WarnContext(ctx, "bad AccessExportReady payload", "err", err)
				return nil
			}
			return h.ProcessorReply(ctx, ev.GetRequestId(), ev.GetProcessor(), false, "", ev.GetObjectKey())
		}
		return nil
	}
}
