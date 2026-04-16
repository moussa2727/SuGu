var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
import { IsOptional, IsBoolean, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
export var ConflictResolution;
(function (ConflictResolution) {
    ConflictResolution["LOCAL"] = "local";
    ConflictResolution["SERVER"] = "server";
    ConflictResolution["MERGE"] = "merge";
})(ConflictResolution || (ConflictResolution = {}));
let CartSyncDto = (() => {
    let _forceSync_decorators;
    let _forceSync_initializers = [];
    let _forceSync_extraInitializers = [];
    let _resolveConflicts_decorators;
    let _resolveConflicts_initializers = [];
    let _resolveConflicts_extraInitializers = [];
    return class CartSyncDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _forceSync_decorators = [ApiPropertyOptional({
                    description: 'Forcer la synchronisation même si aucune différence détectée',
                    example: false,
                    default: false,
                }), IsOptional(), IsBoolean()];
            _resolveConflicts_decorators = [ApiPropertyOptional({
                    description: 'Stratégie de résolution des conflits',
                    enum: ConflictResolution,
                    example: ConflictResolution.MERGE,
                    default: ConflictResolution.MERGE,
                }), IsOptional(), IsEnum(ConflictResolution)];
            __esDecorate(null, null, _forceSync_decorators, { kind: "field", name: "forceSync", static: false, private: false, access: { has: obj => "forceSync" in obj, get: obj => obj.forceSync, set: (obj, value) => { obj.forceSync = value; } }, metadata: _metadata }, _forceSync_initializers, _forceSync_extraInitializers);
            __esDecorate(null, null, _resolveConflicts_decorators, { kind: "field", name: "resolveConflicts", static: false, private: false, access: { has: obj => "resolveConflicts" in obj, get: obj => obj.resolveConflicts, set: (obj, value) => { obj.resolveConflicts = value; } }, metadata: _metadata }, _resolveConflicts_initializers, _resolveConflicts_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        forceSync = __runInitializers(this, _forceSync_initializers, void 0);
        resolveConflicts = (__runInitializers(this, _forceSync_extraInitializers), __runInitializers(this, _resolveConflicts_initializers, void 0));
        constructor() {
            __runInitializers(this, _resolveConflicts_extraInitializers);
        }
    };
})();
export { CartSyncDto };
