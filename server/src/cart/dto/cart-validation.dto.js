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
import { IsOptional, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
let CartValidationDto = (() => {
    let _cartId_decorators;
    let _cartId_initializers = [];
    let _cartId_extraInitializers = [];
    let _checkStock_decorators;
    let _checkStock_initializers = [];
    let _checkStock_extraInitializers = [];
    let _checkPrices_decorators;
    let _checkPrices_initializers = [];
    let _checkPrices_extraInitializers = [];
    let _checkAvailability_decorators;
    let _checkAvailability_initializers = [];
    let _checkAvailability_extraInitializers = [];
    return class CartValidationDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _cartId_decorators = [ApiPropertyOptional({
                    description: 'ID du panier à valider',
                    example: 'cart-uuid',
                }), IsOptional()];
            _checkStock_decorators = [ApiPropertyOptional({
                    description: 'Vérifier la disponibilité en stock',
                    example: true,
                    default: true,
                }), IsOptional(), IsBoolean()];
            _checkPrices_decorators = [ApiPropertyOptional({
                    description: 'Vérifier la cohérence des prix',
                    example: true,
                    default: true,
                }), IsOptional(), IsBoolean()];
            _checkAvailability_decorators = [ApiPropertyOptional({
                    description: 'Vérifier la disponibilité des produits',
                    example: true,
                    default: true,
                }), IsOptional(), IsBoolean()];
            __esDecorate(null, null, _cartId_decorators, { kind: "field", name: "cartId", static: false, private: false, access: { has: obj => "cartId" in obj, get: obj => obj.cartId, set: (obj, value) => { obj.cartId = value; } }, metadata: _metadata }, _cartId_initializers, _cartId_extraInitializers);
            __esDecorate(null, null, _checkStock_decorators, { kind: "field", name: "checkStock", static: false, private: false, access: { has: obj => "checkStock" in obj, get: obj => obj.checkStock, set: (obj, value) => { obj.checkStock = value; } }, metadata: _metadata }, _checkStock_initializers, _checkStock_extraInitializers);
            __esDecorate(null, null, _checkPrices_decorators, { kind: "field", name: "checkPrices", static: false, private: false, access: { has: obj => "checkPrices" in obj, get: obj => obj.checkPrices, set: (obj, value) => { obj.checkPrices = value; } }, metadata: _metadata }, _checkPrices_initializers, _checkPrices_extraInitializers);
            __esDecorate(null, null, _checkAvailability_decorators, { kind: "field", name: "checkAvailability", static: false, private: false, access: { has: obj => "checkAvailability" in obj, get: obj => obj.checkAvailability, set: (obj, value) => { obj.checkAvailability = value; } }, metadata: _metadata }, _checkAvailability_initializers, _checkAvailability_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        cartId = __runInitializers(this, _cartId_initializers, void 0);
        checkStock = (__runInitializers(this, _cartId_extraInitializers), __runInitializers(this, _checkStock_initializers, void 0));
        checkPrices = (__runInitializers(this, _checkStock_extraInitializers), __runInitializers(this, _checkPrices_initializers, void 0));
        checkAvailability = (__runInitializers(this, _checkPrices_extraInitializers), __runInitializers(this, _checkAvailability_initializers, void 0));
        constructor() {
            __runInitializers(this, _checkAvailability_extraInitializers);
        }
    };
})();
export { CartValidationDto };
