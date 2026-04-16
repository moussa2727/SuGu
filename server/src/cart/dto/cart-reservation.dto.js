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
import { IsString, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
let CartReservationDto = (() => {
    let _cartId_decorators;
    let _cartId_initializers = [];
    let _cartId_extraInitializers = [];
    let _durationMinutes_decorators;
    let _durationMinutes_initializers = [];
    let _durationMinutes_extraInitializers = [];
    return class CartReservationDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _cartId_decorators = [ApiProperty({
                    description: 'ID du panier à réserver',
                    example: 'cart-uuid',
                }), IsString({ message: "L'ID du panier doit être une chaîne de caractères" })];
            _durationMinutes_decorators = [ApiProperty({
                    description: 'Durée de la réservation en minutes',
                    example: 30,
                    minimum: 5,
                    maximum: 1440,
                }), IsInt({ message: 'La durée doit être un nombre entier' }), Min(5, { message: 'La durée minimale est de 5 minutes' }), Max(1440, { message: 'La durée maximale est de 24 heures (1440 minutes)' })];
            __esDecorate(null, null, _cartId_decorators, { kind: "field", name: "cartId", static: false, private: false, access: { has: obj => "cartId" in obj, get: obj => obj.cartId, set: (obj, value) => { obj.cartId = value; } }, metadata: _metadata }, _cartId_initializers, _cartId_extraInitializers);
            __esDecorate(null, null, _durationMinutes_decorators, { kind: "field", name: "durationMinutes", static: false, private: false, access: { has: obj => "durationMinutes" in obj, get: obj => obj.durationMinutes, set: (obj, value) => { obj.durationMinutes = value; } }, metadata: _metadata }, _durationMinutes_initializers, _durationMinutes_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        cartId = __runInitializers(this, _cartId_initializers, void 0);
        durationMinutes = (__runInitializers(this, _cartId_extraInitializers), __runInitializers(this, _durationMinutes_initializers, void 0));
        constructor() {
            __runInitializers(this, _durationMinutes_extraInitializers);
        }
    };
})();
export { CartReservationDto };
